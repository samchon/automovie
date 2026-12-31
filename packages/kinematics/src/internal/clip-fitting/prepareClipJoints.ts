import {
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import { CLIP_DEGENERATE } from "./CLIP_DEGENERATE";
import type { IClipFrame } from "./IClipFrame";
import type { IClipJoint } from "./IClipJoint";
import type { IClipLink } from "./IClipLink";
import type { IClipTip } from "./IClipTip";
import { clipFinding } from "./clipFinding";
import { listClipChain } from "./listClipChain";
import { prepareTipFinder } from "./prepareTipFinder";
import { shareClipLengths } from "./shareClipLengths";

/**
 * Tell from which links of the recording each link of the rig takes its attitude.
 *
 * A pair is a chain of one link on one. Turns stand at the end of each recorded link by
 * its share of the chain's length, the turn of what carries the chain at its begin, and
 * a link of the rig takes the turn at the share at which it ends. So the last link has
 * exactly the last turn, whatever the numbers of links are. One whose direction is not
 * known takes over the attitude instead, and that is told.
 *
 * @param frames The links of the rig in the compared pose.
 */
export function prepareClipJoints(
  props: AutoMovieKinematicsClipFitting.IProps,
  links: readonly IClipLink[],
  compared: IClipFrame,
  frames: Float64Array,
): { readonly joints: readonly IClipJoint[]; readonly findings: readonly Finding[] } {
  const { rig, map } = props;
  let find: ReturnType<typeof prepareTipFinder> | undefined;
  const findings: Finding[] = [];
  const joints: IClipJoint[] = [];
  const own = (link: number): IAutoMovieQuaternion => quaternionAt(
    frames,
    7 * link + 3,
  );
  if (!map.pairs.length && !map.chains.length) {
    const root = map.carrier === undefined ? 0 : links.findIndex(({ id }) => id === map.carrier);
    return { joints: [{ link: 0, share: 1, rest: own(0), sources: [root, root] }], findings };
  }
  const targetIndex = new Map(rig.links.map(({ id }, index) => [id, index]));
  const sourceIndex = new Map(links.map(({ id }, index) => [id, index]));
  const named = (id: string): number => targetIndex.get(id)!;

  const entries = [
    ...map.pairs.map(({ from, to, align }, index) => ({ from: [from, from], to: [to, to], align, segments: ["map", "pairs", index] })),
    ...map.chains.map(({ from, to, align }, index) => ({ from: [...from], to: [...to], align, segments: ["map", "chains", index] })),
  ];
  for (const { from, to, align, segments } of entries) {
    const sources: readonly number[] = listClipChain(
      (link) => links[link]!.parent,
      sourceIndex.get(from[0]!)!,
      sourceIndex.get(from[1]!)!,
    )!;
    const targets: readonly number[] = listClipChain(
      (link) => rig.links[link]!.parent,
      named(to[0]!),
      named(to[1]!),
    )!;
    if (align !== "direction" && targets.length === 1 && sources.length === 1) {
      const link = targets[0]!;
      const source = sources[0]!;
      joints.push({ link, share: 1, rest: own(link), sources: [links[source]!.parent, source] });
      continue;
    }
    find ??= prepareTipFinder(props, links, compared, frames, targetIndex, sourceIndex);
    const tips: readonly IClipTip[] = find(sources.at(-1)!, targets.at(-1)!);
    const tip: IClipTip | null = tips.length === 1 ? tips[0]! : null;
    const starts: readonly IAutoMovieVector3[] = [
      ...sources.map((link) => vectorAt(compared.places, 3 * link)),
      ...(tip ? [tip.source] : []),
    ];
    const begins: readonly IAutoMovieVector3[] = [
      ...targets.map((link) => vectorAt(frames, 7 * link)),
      ...(tip ? [tip.target] : []),
    ];
    const shares: readonly number[] = shareClipLengths(starts, sources.length);
    const ends: readonly number[] = shareClipLengths(begins, targets.length);

    let below = 0;
    targets.forEach((link, index) => {
      // Among links that end at one share the lowest one counts.
      while (below + 1 < shares.length && shares[below]! < ends[index]! - CLIP_DEGENERATE) ++below;
      while (
        below + 1 < shares.length && shares[below + 1]! - shares[below]! <= CLIP_DEGENERATE
      )
        ++below;
      const before: number = below > 0 ? shares[below - 1]! : 0;
      const share: number = shares[below]! - ends[index]! <= CLIP_DEGENERATE ? 1 : (ends[index]! - before) / (shares[below]! - before);
      let rest: IAutoMovieQuaternion = own(link);
      direction: if (align === "direction") {
        const source: IAutoMovieVector3 | null = starts[below + 1] ? AutoMovieGeometryVector3.subtract(starts[below + 1]!, starts[below]!) : null;
        const target: IAutoMovieVector3 | null = begins[index + 1] ? AutoMovieGeometryVector3.subtract(begins[index + 1]!, begins[index]!) : null;
        if (!source || !target) {
          findings.push(clipFinding("error", {
            kind: tips.length ? "ambiguous" : "missing", segments, value: tips.length,
            expected: "One mapped joint, touch or end below the link, to which it points",
            reason: tips.length
              ? `${rig.links[link]!.id} leads to ${tips.length} mapped places, so it has no single direction. The attitude is taken over.`
              : `Nothing below ${rig.links[link]!.id} is mapped, so its direction is not known. The attitude is taken over.`,
            fix: "Take over the attitude, or map what it points to.",
          }));
          break direction;
        }
        const turned: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(map.place.turn, source);
        const product: number = AutoMovieGeometryVector3.length(turned) * AutoMovieGeometryVector3.length(target);
        if (
          AutoMovieGeometryVector3.dot(turned, target) <= 0 && AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(turned, target)) <= CLIP_DEGENERATE * product
        ) {
          findings.push(clipFinding("error", {
            kind: "range", segments, value: product > 0 ? 180 : 0,
            expected: "Two directions that are not opposite in the compared poses",
            reason: product > 0
              ? `${rig.links[link]!.id} points against ${links[sources[below]!]!.id} in the compared poses, and no turn between them is the shortest. The attitude is taken over.`
              : `${rig.links[link]!.id} or ${links[sources[below]!]!.id} has no length, so it points nowhere. The attitude is taken over.`,
            fix: product > 0 ? "Bring both bodies into a more similar posture by `compare` or `place.values`." : "Take over the attitude.",
          }));
          break direction;
        }
        rest = AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.inverse(AutoMovieGeometryRotationOperations.shortestArcBetween(turned, target)), rest);
      }
      joints.push({ link, share, rest, sources: [below > 0 ? sources[below - 1]! : links[sources[0]!]!.parent, sources[below]!] });
    });
  }
  if (!joints.some(({ link }) => link === 0)) {
    const carrier: number = map.carrier === undefined
      ? 0
      : sourceIndex.get(map.carrier)!;
    joints.push({
      link: 0,
      share: 1,
      rest: own(0),
      sources: [carrier, carrier],
    });
  }
  return { joints, findings };
}

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
