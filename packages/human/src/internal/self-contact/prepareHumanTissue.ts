import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBoneForm } from "../skin-rig/IHumanBoneForm";
import { humanBoneForm } from "../skin-rig/humanBoneForm";
import { listLinkParents } from "../skin-rig/listLinkParents";
import { HUMAN_TISSUE_SHARE } from "./HUMAN_TISSUE_SHARE";
import type { IHumanTissue } from "./IHumanTissue";

/**
 * Prepare the thickness of the soft tissue under any place of a person's skin.
 *
 * A bone has the form of the skin round it, made smaller about its own middle. So the tissue is
 * the way from that middle to the skin without the share that is bone. The middle lies on the line
 * from the joint to the middle of the joints that ride it, or to the middle of the segment's own
 * skin where the segment ends, moved to the side on which the bone lies bare.
 *
 * Declared are the shares of `HUMAN_BONE_FORMS`. Calculated are, once for a region that is asked,
 * the middle and the mean radius of its skin, and for a place one nearest point on a line. All of
 * it is read at rest: the tissue is as thick as it is before anything presses it.
 * A part of enamel has no soft tissue, by its material.
 *
 * @param prepared The skin whose bones and joints are read.
 * @param rest Rest places of the body skin and its parts, `[x, y, z, ...]`, metres.
 * @param regions Region names by number.
 * @param vertexRegions The region of each vertex.
 * @param members Ordered region members shared with pressure measurement.
 * @returns The tissue of a region at one of its vertices, `null` for a region without a bone.
 */
export function prepareHumanTissue(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "model" | "restBones" | "mouthMeshes">,
  rest: ArrayLike<number>,
  regions: readonly string[],
  vertexRegions: ArrayLike<number>,
  members?: (region: number) => readonly number[],
): (region: string, vertex: number) => IHumanTissue | null {
  const joints: ReadonlyMap<string, IAutoMovieVector3> = new Map(
    prepared.restBones.map(({ bone, worldPosition }) => [bone, worldPosition]),
  );
  const parents: ReadonlyMap<string, string | null> = listLinkParents(
    prepared.model.rig!.rig,
  );
  const hard: ReadonlySet<string> = new Set(
    prepared.mouthMeshes
      .filter(({ material }): boolean => material === "human.enamel")
      .map(({ name }): string => name),
  );
  const segments: Map<string, ISegment | null> = new Map();
  const place = (vertex: number): IAutoMovieVector3 => ({
    x: rest[3 * vertex]!,
    y: rest[3 * vertex + 1]!,
    z: rest[3 * vertex + 2]!,
  });

  return (region: string, vertex: number): IHumanTissue | null => {
    if (hard.has(region)) return { thickness: 0, share: 0 };
    let segment: ISegment | null | undefined = segments.get(region);
    if (segment === undefined) {
      segment = segmentOf(region);
      segments.set(region, segment);
    }
    if (segment === null) return null;
    const at: IAutoMovieVector3 = place(vertex);
    return {
      thickness:
        (1 - segment.bone) *
        AutoMovieGeometryVector3.distance(at, AutoMovieGeometryVector3.add(nearest(segment, at), segment.moved)),
      share: HUMAN_TISSUE_SHARE,
    };
  };

  function segmentOf(region: string): ISegment | null {
    const form: IHumanBoneForm | undefined = humanBoneForm(region);
    const from: IAutoMovieVector3 | undefined = joints.get(region);
    const number: number = regions.indexOf(region);
    if (form === undefined || from === undefined || number < 0) return null;
    const skin: IAutoMovieVector3[] = [];
    if (members) {
      for (const v of members(number)) skin.push(place(v));
    } else {
      for (let v: number = 0; v < vertexRegions.length; ++v)
        if (vertexRegions[v] === number) skin.push(place(v));
    }
    if (skin.length === 0) return null;
    const riding: IAutoMovieVector3[] = form.ends
      ? []
      : [...parents].flatMap(([link, parent]) => {
          const at: IAutoMovieVector3 | undefined = joints.get(link);
          return parent === region && humanBoneForm(link) && at !== undefined
            ? [at]
            : [];
        });
    const line: ILine = {
      from,
      to: AutoMovieGeometryVector3.mean(riding.length === 0 ? skin : riding),
    };
    return {
      ...line,
      bone: form.bone,
      moved: movedOf(form.toward, line, skin),
    };
  }

  /** Prepared skin faces +X and has its right at +Z. */
  function movedOf(
    toward: IHumanBoneForm.IToward | undefined,
    line: ILine,
    skin: readonly IAutoMovieVector3[],
  ): IAutoMovieVector3 {
    if (toward === undefined) return { x: 0, y: 0, z: 0 };
    const radius: number =
      skin.reduce((sum, at) => sum + AutoMovieGeometryVector3.distance(at, nearest(line, at)), 0) /
      skin.length;
    const angle: number = (toward.direction * Math.PI) / 180;
    const outer: number = line.from.z < 0 ? -1 : 1;
    return AutoMovieGeometryVector3.scale(
      {
        x: AutoMovieGeometryMath.sin(angle),
        y: 0,
        z: outer * AutoMovieGeometryMath.cos(angle),
      },
      toward.share * radius,
    );
  }
}

/** The point of a line between its two ends that lies nearest to a place. */
function nearest(line: ILine, at: IAutoMovieVector3): IAutoMovieVector3 {
  const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(line.to, line.from);
  const square: number = AutoMovieGeometryVector3.dot(way, way);
  if (square === 0) return line.from;
  const share: number = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(at, line.from), way) / square;
  return AutoMovieGeometryVector3.addScaled(line.from, way, Math.min(1, Math.max(0, share)));
}

interface ILine {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
}

/** The line of a segment with the bone round it. */
interface ISegment extends ILine {
  readonly bone: number;

  /** From the line to the middle of the bone, metres. */
  readonly moved: IAutoMovieVector3;
}
