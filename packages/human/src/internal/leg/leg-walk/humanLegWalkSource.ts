import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryViewParameter,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieHumanLegBones,
  IAutoMovieHumanLegWalk,
  IAutoMovieHumanWalkPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanWalkPartSource } from "../../construction/walk-part/humanWalkPartSource";
import { continueHumanBoneAxis } from "../../kinematics/bone-axis/continueHumanBoneAxis";
import { HUMAN_LEG_WALK_ORDER } from "./HUMAN_LEG_WALK_ORDER";
import { HUMAN_LEG_WALK_SITES } from "./HUMAN_LEG_WALK_SITES";

/**
 * Declare the base leg and its authoritative bone-to-station mapping. define
 * owns an optional actual-parent proximal replacement. The foot borrows the
 * unchanged distal authority shared with that final definition;
 * complete-parent and production-loft requests still require the actual
 * parent. All coordinates and station lengths use calibration millimetres.
 */
export function humanLegWalkSource(
  name: string,
  bones: Pick<IAutoMovieHumanLegBones.IBones, "hip" | "knee" | "ankle">,
  law: IAutoMovieHumanLegWalk.ILaw,
  gap: number,
): IAutoMovieResult<IAutoMovieHumanWalkPart.ISource, IAutoMovieGeometryError, null> {
  const laws: IAutoMovieHumanLegWalk.ISiteLaw[] = HUMAN_LEG_WALK_SITES.map(
    (s: string): IAutoMovieHumanLegWalk.ISiteLaw => law(s),
  );
  function reach(l: IAutoMovieHumanLegWalk.ISiteLaw): number {
    return Math.max(...l.edges.map(Math.abs));
  }
  const top: Vec3 = continueHumanBoneAxis(
    bones.knee,
    bones.hip,
    reach(laws[0]!),
  );
  const bottom: Vec3 = continueHumanBoneAxis(
    bones.knee,
    bones.ankle,
    reach(laws[laws.length - 1]!),
  );

  // A site's share of its bone from its height: the femur (bone 1) from
  // the hip down, the tibia (bone 2) from the knee down.
  function place(height: number): ISourcePlaceResult {
    return height >= bones.knee[1]
      ? {
          bone: 1,
          share: (bones.hip[1] - height) / (bones.hip[1] - bones.knee[1]),
        }
      : {
          bone: 2,
          share: (bones.knee[1] - height) / (bones.knee[1] - bones.ankle[1]),
        };
  }
  // A leg and its mirror (J6) meet at the median plane and never cross it:
  // a site's edge toward the plane stops there, measured from the bone's
  // line at the site.
  function median(
    height: number,
    edges: [number, number, number, number],
  ): [number, number, number, number] {
    const { bone, share } = place(height);
    const [from, to]: [Vec3, Vec3] =
      bone === 1 ? [bones.hip, bones.knee] : [bones.knee, bones.ankle];
    const z: number = from[2] + share * (to[2] - from[2]);
    return z > 0
      ? [edges[0], edges[1], edges[2], Math.max(edges[3], -z)]
      : z < 0
        ? [edges[0], Math.min(edges[1], -z), edges[2], edges[3]]
        : edges;
  }
  // The retained profile rows constrain the source shape itself, instead
  // of reading that profile at five sites and replacing it by a sparse
  // angle spline influenced by the two hidden poles. Public tapes remain
  // their own unaltered sites. The intermediate rows are not measurements.
  const placed: ISourcePlacedItem[] = [...HUMAN_LEG_WALK_SITES, ...(law.intermediate ?? [])]
    .map(
      (
        site: string,
      ): { site: string; law: IAutoMovieHumanLegWalk.ISiteLaw } => ({
        site,
        law: law(site),
      }),
    )
    .sort(
      (
        a: { law: IAutoMovieHumanLegWalk.ISiteLaw },
        b: { law: IAutoMovieHumanLegWalk.ISiteLaw },
      ): number => b.law.height - a.law.height,
    );
  const sites: IAutoMovieHumanWalkPart.ISite[] = placed.map(
    (site: {
      site: string;
      law: IAutoMovieHumanLegWalk.ISiteLaw;
    }): IAutoMovieHumanWalkPart.ISite => ({
      site: site.site,
      ...place(site.law.height),
      edges: median(site.law.height, site.law.edges),
      fullness: { type: "girth", girth: site.law.girth },
    }),
  );
  const knee: IAutoMovieHumanLegWalk.ISiteLaw = laws[HUMAN_LEG_WALK_SITES.indexOf(
    "knee",
  )]!;
  const source: ReturnType<typeof humanWalkPartSource> = humanWalkPartSource({
    name,
    centres: [top, bones.hip, bones.knee, bones.ankle, bottom],

    // The hip and the ankle continue their bones straight (no turn): their
    // half lengths only keep the turns apart. The knee turns over its depth.
    joints: [
      { half: 1 },
      { half: (knee.edges[0] - knee.edges[2]) / 2 },
      { half: 1 },
    ],
    u: [1, 0, 0],
    sites,

    // Declared extension domes close the base source. Actual local parent
    // transfer and final hidden-containment/crossing admission are separate.
    base: true,
    tip: 0,
    order: HUMAN_LEG_WALK_ORDER,
    samples: HUMAN_LEG_WALK_ORDER,
    gap,
  });
  if (!source.success) return source;
  const { input } = source.value;
  const pole = input.pole;
  if (pole?.end !== "both") return source;

  // On a clipped intermediate thigh row the medial edge follows the
  // femur's lateral offset. A natural spline through just the clipped
  // values can swing through the median plane before the first free row.
  // Keep the public thigh's original jets and the entire proximal dome.
  const slope: number = (bones.knee[2] - bones.hip[2]) /
    AutoMovieGeometrySolidVector.distance(bones.hip, bones.knee);
  for (const [i, site] of input.sites.entries()) {
    const row = sites[i]!;
    if (row.bone !== 1 || !law.intermediate?.includes(row.site)) continue;
    const raw = placed[i]!.law.edges;
    // The walk-to-engine reflection exchanges and negates the side pair.
    const quarter = row.edges[3] !== raw[3] ? 1 : row.edges[1] !== raw[1] ? 3 : null;
    if (quarter === null) continue;
    const jet = AutoMovieGeometryViewParameter.inverseJet(
      { type: "angle", bottom: pole.bottom, top: pole.top },
      site.station,
    );
    if (jet === null) continue;
    site.jets = [undefined, undefined, undefined, undefined];
    site.jets[quarter] = {
      first: slope * jet[0] * Math.PI,
      second: slope * jet[1] * Math.PI * Math.PI,
    };
  }
  return source;
}

interface ISourcePlaceResult {
  bone: number;
  share: number;
}

interface ISourcePlacedItem {
  site: string;
  law: IAutoMovieHumanLegWalk.ISiteLaw;
}

/**
 * A calibration-mm point or a unit path direction.
 */
type Vec3 = AutoMovieVector3Tuple;
