import {
  AutoMovieCoreViewOutline,
  AutoMovieCoreViewOutlineRead,
  AutoMovieCoreViewSection,
} from "@automovie/core";
import type {
  IAutoMovieHumanEar,
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadEarFrame,
  IAutoMovieHumanHeadEarPlate,
  IAutoMovieHumanHeadEarRidge,
  IAutoMovieHumanHeadFeatures,
  IAutoMovieHumanHeadLayout,
  IAutoMovieHumanHeadPrior,
  IAutoMovieHumanPair,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanResultReason } from "../../result/humanResultReason";
import { humanHeadDomeAttempt } from "../head-dome/humanHeadDomeAttempt";
import { humanHeadEarFrameOf } from "../head-ear-frame/humanHeadEarFrameOf";
import { humanHeadEarPlateOf } from "../head-ear-plate/humanHeadEarPlateOf";
import { humanHeadEarRidgeOf } from "../head-ear-ridge/humanHeadEarRidgeOf";
import { humanHeadEarRidgePort } from "../head-ear-ridge/humanHeadEarRidgePort";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";
import { HUMAN_HEAD_EAR_PARTS_INSET } from "./HUMAN_HEAD_EAR_PARTS_INSET";

/**
 * Both auricles and their parts.
 *
 * @param plan The landmark skeleton.
 * @param mass The actual original head source shared by this composition.
 * @param ears The two auricles' inputs, world mm.
 * @param tops Each auricle's top height, calibration mm, from its published
 *   place over the tragion.
 */
export function humanHeadEarPartsOf(
  plan: IAutoMovieHumanHeadLayout,
  mass: IAutoMovieViewPart,
  ears: IAutoMovieHumanPair<IAutoMovieHumanEar>,
  tops?: IAutoMovieHumanPair<number>,
  attempts?: IAutoMovieHumanHeadDome.IAttempt[],
): IAutoMovieHumanHeadFeatures.IFeature[] {
  const prior: IAutoMovieHumanHeadPrior.IEar =
    HUMAN_HEAD_PRIOR_PRIOR.ear;
  const k: number = plan.scale;
  const out: IAutoMovieHumanHeadFeatures.IFeature[] = [];
  for (const sign of [1, -1] as const) {
    const side: string = sign > 0 ? "left" : "right";
    const f: IAutoMovieHumanHeadEarFrame.IFrame =
      humanHeadEarFrameOf(
        plan,
        mass,
        sign,
        sign > 0 ? ears.left : ears.right,
        tops === undefined ? undefined : sign > 0 ? tops.left : tops.right,
      );
    const s: number = f.scale * k;
    const auricle: string = `auricle.${side}`;

    const plate: IAutoMovieHumanHeadEarPlate.IOutput =
      humanHeadEarPlateOf(plan, mass, f, side);
    out.push({
      part: plate.part,
      view: plate.view,
      join: "merge",
      seed: plate.point(plate.tragion, false),
      contact: plate.tragion,
      size: { height: prior.rim * s, halfExtent: f.breadth / 2 },
      parent: "head.mass",
      elongated: true,
    });
    const outside: number = Math.sign(plate.normal.reduce(
      (sum: number, value: number, i: number): number => sum + value * f.n[i]!, 0,
    ));
    const low: number = plate.bottom;
    const high: number = plate.top;
    const end: number = low + (prior.lobeFrom * (high - low)) / 2;
    const helixPath: [number, number, number][] = insetHelix(
      [
        plate.point(plate.attachment, false),
        plate.point(high, true),
        plate.point(plate.attachment, true),
        plate.point(plate.tragion, true),
        plate.point((plate.tragion + end) / 2, true),
        plate.point(end, true),
      ],
      plate,
      (prior.helix[0]! * s) / 2,
    );
    /**
     * A ridge follows the source path; its attachment failure remains
     * visible to the tree.
     */
    function ridge(
      name: string,
      path: [number, number, number][],
      row: readonly number[],
      ports: IAutoMovieHumanHeadEarRidge.IPorts = {},
    ): IAutoMovieHumanHeadEarRidge.IRidge {
      const height: number = (row[0]! * s) / 2;
      const width: number = (row[2]! * s) / 2;
      // The original guide lies in the plate's median plane. Place the
      // raised portion on its actual outer ellipse, retaining the buried
      // anchors and the single shared fork section.
      if (ports.start !== undefined || ports.end !== undefined) {
        const middle = path[1]!;
        const field = plate.section(middle[1]);
        const lateral: number = plate.across.reduce(
          (sum: number, x: number, i: number): number =>
            sum + x * (middle[i]! - field.frame.origin[i]!), 0,
        );
        const ratio: number = lateral / field.inputs.extents[lateral > 0 ? 0 : 2]!;
        const raise: number = outside * field.inputs.extents[outside > 0 ? 1 : 3]! *
          Math.sqrt(1 - ratio * ratio);
        path[1] = middle.map((v, i) => v + raise * plate.normal[i]!) as [number, number, number];
      }
      const source: IAutoMovieHumanHeadEarRidge.IRidge =
        humanHeadEarRidgeOf(
          `${name}.${side}`,
          path,
          plate.normal,
          height,
          width,
          ports,
        );
      out.push({
        part: source,
        join: "merge",
        seed: path[Math.floor(path.length / 2)]!,
        contact: 0,
        size: { height: height * 2, halfExtent: width },
        parent: auricle,
        elongated: true,
      });
      return source;
    }
    ridge("ear.helix", helixPath, prior.helix);
    /**
     * The retained inward distance is a breadth-scaled offset from the
     * posterior path, not a shortened straight oval.
     */
    function inner(a: number, inward: number): [number, number, number] {
      return plate
        .point(a, true)
        .map(
          (v: number, i: number): number => v - inward * plate.across[i]!,
        ) as [number, number, number];
    }
    const offset: number = prior.antihelix[1]! * s;
    const fork: number = (plate.tragion + plate.attachment) / 2;
    const forkPoint: [number, number, number] = inner(fork, offset);
    const antihelix: IAutoMovieHumanHeadEarRidge.IRidge = ridge(
      "ear.antihelix",
      [inner(end, offset), inner(plate.tragion, offset), forkPoint],
      prior.antihelix,
      { end: `ear.fork.${side}` },
    );
    const junction: IAutoMovieHumanHeadEarRidge.IPort =
      humanHeadEarRidgePort(antihelix, `ear.fork.${side}`);
    // These are hidden pole and spline guides, not measured landmarks.
    // The plate has equal anterior and posterior semi-axes. Its centre
    // maximizes the smaller rim clearance for a buried superior pole.
    const superior: number = high - prior.helix[1]! * s;
    ridge(
      "ear.crus.superior",
      [
        forkPoint,
        inner((fork + high) / 2, offset),
        plate.section(superior).frame.origin,
      ],
      prior.antihelix,
      { start: junction },
    );
    // Route the inferior branch through the anterior half. Each midpoint
    // maximizes the smaller gap to its two bounds, first in height between
    // fork and attachment, then across between the anterior rim and axis.
    // At the attachment reserve the two projected half-widths in series.
    // The prior stores diameters in calibration units.
    const level: number = (fork + plate.attachment) / 2;
    const section: IAutoMovieHumanHeadEarPlate.ISection = plate.section(level);
    const inset: number = ((prior.helix[2]! + prior.antihelix[2]!) * s) / 2;
    ridge(
      "ear.crus.inferior",
      [
        forkPoint,
        section.frame.origin.map(
          (v: number, i: number): number =>
            v - (section.inputs.extents[2] * plate.across[i]!) / 2,
        ) as [number, number, number],
        plate.point(plate.attachment, false).map(
          (v: number, i: number): number => v + inset * plate.across[i]!,
        ) as [number, number, number],
      ],
      prior.antihelix,
      { start: junction },
    );

    // The concha's rim plane belongs to this source plate. Cho's g-h/b-k
    // dimensions are separate from ear breadth; Zhu's rim-plane-to-floor
    // depth is separate from scalp protrusion. The oval rim and the
    // retained along/width placement below are modelling conventions.
    const c: readonly number[] = prior.concha;
    const along: number = (low + high) / 2 + c[2]! * (high - low);
    const front: [number, number, number] = plate.point(along, false);
    const back: [number, number, number] = plate.point(along, true);
    const outward: [number, number, number] = plate.normal.map(
      (v: number): number =>
        v *
        (plate.normal.reduce(
          (sum: number, x: number, i: number): number => sum + x * f.n[i]!,
          0,
        ) > 0
          ? 1
          : -1),
    ) as [number, number, number];
    const dot: number = f.a.reduce(
      (sum: number, value: number, i: number): number =>
        sum + value * outward[i]!,
      0,
    );
    const projected: [number, number, number] = f.a.map(
      (value: number, i: number): number => value - dot * outward[i]!,
    ) as [number, number, number];
    const norm: number = Math.hypot(...projected);
    if (norm <= 0 || Math.abs(norm) === Infinity)
      throw new Error(
        "Concha long direction has no projection into its own rim plane",
      );
    const conchalAlong: [number, number, number] = projected.map(
      (value: number): number => value / norm,
    ) as [number, number, number];
    const rim: [number, number, number] = front.map(
      (v: number, i: number): number =>
        v + c[1]! * (back[i]! - v) + prior.rim * s * outward[i]!,
    ) as [number, number, number];
    const feminine: boolean = plan.sex === 1;
    const length: number = (feminine ? (sign > 0 ? 27.0 : 27.4) : 28.0) * k;
    const breadth: number =
      (feminine ? (sign > 0 ? 18.2 : 18.1) : sign > 0 ? 18.7 : 18.8) * k;
    const depth: number = (sign > 0 ? 9.65 : 9.53) * k;
    out.push(
      ...part(
        `ear.concha.${side}`,
        auricle,
        "diff",
        rim.map(
          (v: number, i: number): number => v + HUMAN_HEAD_EAR_PARTS_INSET * outward[i]!,
        ) as [number, number, number],
        outward.map((v: number): number => -v) as [number, number, number],
        conchalAlong,
        [length / 2, breadth / 2, length / 2, breadth / 2],
        HUMAN_HEAD_EAR_PARTS_INSET + depth,
        2,
        rim,
        prior.rim * s,
        plate.part,
        attempts,
      ),
    );
  }
  return out;
}

/**
 * The plate boundary is the outside rim, not a tube centreline. Offset the
 * retained circular helix inward by its existing radius. The upper source
 * control then solves the exact natural-axis height bound T-R; this is a
 * public anatomical envelope, never a reference or mesh fit. Original guide
 * observations still judge the whole resulting path.
 */
function insetHelix(
  boundary: [number, number, number][],
  plate: IAutoMovieHumanHeadEarPlate.IOutput,
  radius: number,
): [number, number, number][] {
  const middle: number = (plate.top + plate.bottom) / 2;
  const front: [number, number, number] = plate.point(middle, false);
  const back: [number, number, number] = plate.point(middle, true);
  const inside: [number, number, number] = front.map(
    (value: number, i: number): number => (value + back[i]!) / 2,
  ) as [number, number, number];
  const path: [number, number, number][] = boundary.map(
    (
      point: [number, number, number],
      i: number,
    ): [number, number, number] => {
      if (i === 1) return [point[0], point[1] - radius, point[2]];
      const before: [number, number, number] = boundary[Math.max(0, i - 1)]!;
      const after: [number, number, number] =
        boundary[Math.min(boundary.length - 1, i + 1)]!;
      const tangent: [number, number, number] = after.map(
        (value: number, k: number): number => value - before[k]!,
      ) as [number, number, number];
      const n: [number, number, number] = plate.normal;
      const inward: [number, number, number] = [
        n[1] * tangent[2] - n[2] * tangent[1],
        n[2] * tangent[0] - n[0] * tangent[2],
        n[0] * tangent[1] - n[1] * tangent[0],
      ];
      const length: number = Math.hypot(...inward);
      if (length <= 0)
        throw new Error("Helix boundary has no inward path direction");
      const sign: number =
        inward.reduce(
          (sum: number, value: number, k: number): number =>
            sum + value * (inside[k]! - point[k]!),
          0,
        ) >= 0
          ? 1
          : -1;
      return point.map(
        (value: number, k: number): number =>
          value + (sign * radius * inward[k]!) / length,
      ) as [number, number, number];
    },
  );
  function maximum(): number {
    const stations: number[] = [0];
    for (let i: number = 1; i < path.length; i++)
      stations.push(
        stations[i - 1]! +
          Math.hypot(
            ...path[i]!.map(
              (value: number, k: number): number =>
                value - path[i - 1]![k]!,
            ),
          ),
      );
    const sourceResult: IAutoMovieViewOutline.IResult =
      AutoMovieCoreViewOutline.create({
        knots: path.map(
          (
            point: [number, number, number],
            i: number,
          ): IAutoMovieViewPart.IKnot => ({
            site: `helix.path.${i}`,
            station: stations[i]!,
            value: point[1],
          }),
        ),
      });
    if (!sourceResult.success)
      throw new Error(`Helix height source: ${humanResultReason(sourceResult)}`);
    const source: IAutoMovieViewOutline.IOutline = sourceResult.value;
    return Math.max(
      ...[...stations, ...AutoMovieCoreViewOutline.criticalStations(source)].map(
        (station: number): number => {
          const valueResult = AutoMovieCoreViewOutlineRead.value(
            source,
            station,
          );
          if (!valueResult.success)
            throw new Error(`Helix height source: ${humanResultReason(valueResult)}`);
          return valueResult.value;
        },
      ),
    );
  }
  const limit: number = plate.top - radius;
  if (maximum() > limit) {
    let high: number = path[1]![1];
    let low: number = Math.max(
      ...path
        .filter((_: [number, number, number], i: number): boolean => i !== 1)
        .map((point: [number, number, number]): number => point[1]),
    );
    path[1]![1] = low;
    if (maximum() > limit)
      throw new Error(
        "Helix source cannot fit its declared upper envelope with the retained neighbours",
      );
    for (let i: number = 0; i < 64; i++) {
      const middle: number = (low + high) / 2;
      path[1]![1] = middle;
      if (maximum() > limit) high = middle;
      else low = middle;
    }
    path[1]![1] = low;
  }
  return path;
}

/**
 * One ear part.
 */
function part(
  name: string,
  parent: string,
  join: "merge" | "diff",
  origin: [number, number, number],
  outward: [number, number, number],
  along: [number, number, number],
  extents: [number, number, number, number],
  height: number,
  profile: number,
  seed: [number, number, number],
  rimThickness: number,
  host: IAutoMovieViewPart,
  attempts?: IAutoMovieHumanHeadDome.IAttempt[],
): IAutoMovieHumanHeadFeatures.IFeature[] {
  const h: number = Math.max(HUMAN_HEAD_EAR_PARTS_INSET + 0.5, height);
  const e: [number, number, number, number] = extents.map((x: number): number =>
    Math.max(0.5, Math.abs(x)),
  ) as [number, number, number, number];
  const source: IAutoMovieHumanHeadDome.IPart | null =
    humanHeadDomeAttempt(
      {
        name,
        origin,
        outward,
        along,
        extents: e,
        height: h,
        profile,
        shoulder: AutoMovieCoreViewSection.ELLIPSE,
      },
      host,
      seed,
      attempts,
    );
  return source === null
    ? []
    : [
        {
          part: source,
          join,
          seed,
          contact:
            source.attachment === null || source.attachment.parameter === null
              ? HUMAN_HEAD_EAR_PARTS_INSET
              : source.stations.at(-1)! - h + source.attachment.parameter,
          size: {
            height: h - HUMAN_HEAD_EAR_PARTS_INSET,
            // The fillet must fit the rim as well as the cavity.
            halfExtent: Math.min(...e, rimThickness),
          },
          parent,
          material: host,
          ...(source.attachment === null
            ? {}
            : { attachment: source.attachment }),
          elongated: Math.max(...e) > 2 * Math.min(...e),
        },
      ];
}
