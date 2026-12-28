import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipSpot } from "./IClipSpot";
import type { IClipWay } from "./IClipWay";
import { clipChainRatio } from "./clipChainRatio";
import { clipFinding } from "./clipFinding";
import { findClipLink } from "./findClipLink";
import { findClipNeighbours } from "./findClipNeighbours";
import { findRigEnd } from "./findRigEnd";
import { fixRigSite } from "./fixRigSite";
import { listRigChain } from "./listRigChain";
import { measureClipRate } from "./measureClipRate";
import { measureRigChain } from "./measureRigChain";
import { measureSourceChain } from "./measureSourceChain";
import { placeClipSpot } from "./placeClipSpot";
import { reduceClipKeys } from "./reduceClipKeys";

/**
 * The ways of the ends that keep their place and not their angles.
 *
 * The recorded end is seen from the first joint of its chain in the axes of its carrier,
 * scaled by the lengths of both chains, and laid at the first joint of the rig's chain. An
 * end whose chain has no length on one side is told and gets no way. For a site on loose
 * matter the way is that of its place at rest in the link that carries the matter, which then
 * goes along by its own simulation.
 *
 * @param rested The links of the rig in the compared pose.
 * @param firm Samples that are keys in any case.
 * @param findings Gets what is left out.
 */
export function carryClipEnds(
  { rig, body, map, clip, tolerance }: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  compared: IClipFrame,
  frames: readonly IClipFrame[],
  rested: Float64Array,
  firm: readonly number[],
  findings: StagedFinding[],
): readonly IClipWay[] {
  if (!map.ends.length) return [];
  const endOf = findRigEnd(rig);
  const linkOf = findClipLink(links);
  return map.ends.flatMap(({ end, carrier, tip }): readonly IClipWay[] => {
    const number: number = endOf(end);
    const { from, site } = rig.ends[number]!;
    const { link, transform } = fixRigSite(rig, site);
    const base: number = linkOf(carrier);
    const spot: IClipSpot = { link: linkOf(tip.link), at: tip.at };
    const { length, first } = measureSourceChain(links, compared, base, spot);
    const ratio = clipChainRatio(measureRigChain(rig, rested, number), length);
    if (typeof ratio === "string") {
      findings.push(
        clipFinding("error", {
          kind: "range",
          segments: ["map", "ends"],
          value: end,
          expected: "Two chains with a length above 0",
          reason: `The chain of ${end} ${ratio}, so the end gets no way of its own.`,
          fix: "Name the carrier at which the chain begins, and a tip away from it.",
        }),
      );
      return [];
    }
    const frame: IAutoMovieRigidTransform = {
      position: vectorAt(rested, 7 * from),
      rotation: quaternionAt(rested, 7 * from + 3),
    };
    const begin: IAutoMovieVector3 = Rigid.prepareLocalPoint(frame)(
      vectorAt(rested, 7 * (listRigChain(rig, number)[0] ?? from)),
    );
    const axes: IAutoMovieQuaternion = Q.multiply(
      Q.inverse(frame.rotation),
      Q.multiply(map.place.turn, quaternionAt(compared.turns, 4 * base)),
    );
    const rows: readonly Float64Array[] = frames.map((sample) => {
      const arm: IAutoMovieVector3 = V.subtract(
        placeClipSpot(sample, spot).position,
        vectorAt(sample.places, 3 * first),
      );
      const { x, y, z } = V.addScaled(
        begin,
        Q.rotateVector(
          Q.multiply(axes, Q.inverse(quaternionAt(sample.turns, 4 * base))),
          arm,
        ),
        ratio,
      );
      return Float64Array.of(x, y, z);
    });
    const rates: readonly Float64Array[] = frames.map((_, index) =>
      measureClipRate(
        (at) => rows[at]!,
        3,
        findClipNeighbours(frames, index, clip.loop === "repeat"),
      ),
    );
    const kept: readonly number[] = reduceClipKeys(firm, (one, other, at) => {
      const start: number = frames[one]!.time;
      const seconds: number = frames[other]!.time - start;
      const elapsed: number = frames[at]!.time - start;
      const f = rows[one]!;
      const fr = rates[one]!;
      const t = rows[other]!;
      const tr = rates[other]!;
      const target = rows[at]!;
      const u: number = seconds === 0 ? 0 : elapsed / seconds;
      const u2: number = u * u;
      const u3: number = u2 * u;
      const h00: number = 2 * u3 - 3 * u2 + 1;
      const h10: number = (u3 - 2 * u2 + u) * seconds;
      const h01: number = -2 * u3 + 3 * u2;
      const h11: number = (u3 - u2) * seconds;
      const dx: number = h00 * f[0]! + h10 * fr[0]! + h01 * t[0]! + h11 * tr[0]! - target[0]!;
      const dy: number = h00 * f[1]! + h10 * fr[1]! + h01 * t[1]! + h11 * tr[1]! - target[1]!;
      const dz: number = h00 * f[2]! + h10 * fr[2]! + h01 * t[2]! + h11 * tr[2]! - target[2]!;
      const distance: number = M.hypot(dx, dy, dz);
      if (seconds === 0) return distance / tolerance.distance;
      // Bound the continuous cubic difference on both incident subintervals via the
      // inner Bernstein control: sample error plus one third of the width times rate error.
      const chordBasis: number = (6 * u * (1 - u)) / seconds;
      const fromBasis: number = (1 - u) * (1 - 3 * u);
      const toBasis: number = u * (3 * u - 2);
      const atRate = rates[at]!;
      const dvx: number = chordBasis * (t[0]! - f[0]!) + fromBasis * fr[0]! + toBasis * tr[0]! - atRate[0]!;
      const dvy: number = chordBasis * (t[1]! - f[1]!) + fromBasis * fr[1]! + toBasis * tr[1]! - atRate[1]!;
      const dvz: number = chordBasis * (t[2]! - f[2]!) + fromBasis * fr[2]! + toBasis * tr[2]! - atRate[2]!;
      const width: number = Math.max(
        frames[at + 1]!.time - frames[at]!.time,
        frames[at]!.time - frames[at - 1]!.time,
      );
      return (distance + (width * M.hypot(dvx, dvy, dvz)) / 3) / tolerance.distance;
    });
    return [
      {
        end,
        from: rig.links[from]!.id,
        frame: rig.sites[site]!.loose < 0
          ? { type: "body", body, frame: rig.sites[site]!.id }
          : {
              type: "offset",
              from: { type: "body", body, frame: rig.links[link]!.id },
              by: transform,
            },
        keys: kept.map((index) => ({
          time: frames[index]!.time,
          place: vectorAt(rows[index]!, 0),
          velocity: vectorAt(rates[index]!, 0),
        })),
      },
    ];
  });
}
