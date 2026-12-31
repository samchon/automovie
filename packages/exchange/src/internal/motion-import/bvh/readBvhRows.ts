import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieNodeChannel,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import type { IBvhChannel } from "./IBvhChannel";
import type { IBvhJoint } from "./IBvhJoint";
import type { IBvhScale } from "./IBvhScale";
import type { IReadBvhRowsProps } from "./IReadBvhRowsProps";
import { convertBvhScale } from "./convertBvhScale";

/**
 * Reads the motion rows as one linear track for each moved part of a joint. All tracks
 * share the one list of row times.
 *
 * Every row enters whole or not at all. The first one that cannot be read, whose
 * timestamp overflows, or that would exceed `maxValues` ends the motion with a
 * finding while preserving every earlier complete row.
 *
 * @returns The tracks, empty if no whole row or no known channel is present.
 */
export function readBvhRows(props: IReadBvhRowsProps): IAutoMovieTrack[] {
  const { input, joints, frames, step, point, axes, findings }: IReadBvhRowsProps =
    props;
  const tracks: IAutoMovieTrack[] = [];
  let perRow: number = 0;
  function open(
    { node, channels }: IBvhJoint,
    kind: IBvhChannel["kind"],
    path: IAutoMovieNodeChannel["path"],
  ): number[] | null {
    if (channels.every((channel): boolean => channel?.kind !== kind))
      return null;
    const track: IAutoMovieTrack = {
      channel: { kind: "node", node: node.id, path },
      interpolation: "linear",
      times: [],
      values: [],
    };
    perRow += kind === "rotation" ? 5 : 4;
    tracks.push(track);
    return track.values;
  }
  const moved: IMovedJoint[] = joints.map(
    (joint: IBvhJoint): IMovedJoint => ({
      joint,
      translation: open(joint, "position", "translation"),
      rotation: open(joint, "rotation", "rotation"),
      scale: open(joint, "scale", "scale"),
    }),
  );
  if (tracks.length === 0) return [];
  const row: Float64Array = new Float64Array(
    joints.reduce(
      (sum: number, { channels }: IBvhJoint): number => sum + channels.length,
      0,
    ),
  );
  const turn: Record<IBvhChannel["axis"], (
    angle: number,
  ) => IAutoMovieQuaternion> = {
    x: AutoMovieGeometryQuaternion.prepareAxisAngle(axes[0]),
    y: AutoMovieGeometryQuaternion.prepareAxisAngle(axes[1]),
    z: AutoMovieGeometryQuaternion.prepareAxisAngle(axes[2]),
  };
  const times: number[] = [];
  let sheared: boolean = false;
  /** Adds the row at hand to every track. */
  function add(): void {
    const time: number = times.length * step;
    if (time === Infinity)
      throw new ImportFault(
        "Frame Time",
        `${step} seconds for row ${times.length} exceed any clock.`,
      );
    const points: (IAutoMovieVector3 | null)[] = [];
    let column: number = 0;
    // An overflowing position throws, so all of them come before the first value.
    for (const { joint, translation } of moved) {
      const at: IAutoMovieVector3 = { ...joint.offset };
      for (const channel of joint.channels) {
        const value: number = row[column++]!;
        if (channel?.kind === "position") at[channel.axis] = value;
      }
      points.push(translation === null ? null : point(at));
    }
    column = 0;
    moved.forEach((
      { joint, translation, rotation, scale },
      place: number,
    ): void => {
      let turned: IAutoMovieQuaternion | null = null;
      const factors: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
      for (const channel of joint.channels) {
        const value: number = row[column++]!;
        if (channel === null) continue;
        if (channel.kind === "scale") factors[channel.axis] = value;
        else if (channel.kind === "rotation") {
          const spin: IAutoMovieQuaternion = turn[channel.axis](value % 360);
          turned = turned === null ? spin : AutoMovieGeometryQuaternion.multiply(turned, spin);
        }
      }
      if (translation !== null) {
        const { x, y, z }: IAutoMovieVector3 = points[place]!;
        translation.push(x, y, z);
      }
      if (rotation !== null) {
        const { x, y, z, w }: IAutoMovieQuaternion = turned!;
        rotation.push(x, y, z, w);
      }
      if (scale !== null) {
        const { scale: along, exact }: IBvhScale = convertBvhScale(factors, axes);
        if (!exact && !sheared) {
          sheared = true;
          findings.push({
            path: `${joint.node.name} row ${times.length}`,
            reason:
              "The scale does not follow the world axes under the declared basis. Its factors along them were kept, there and in any later row.",
          });
        }
        scale.push(along.x, along.y, along.z);
      }
    });
    times.push(time);
  }
  takePart(
    findings,
    (): void => {
      while (frames === null ? !input.done() : times.length < frames) {
        if ((times.length + 1) * perRow > props.maxValues)
          throw new ImportFault(
            "MOTION",
            `BVH tracks exceed maxValues (${props.maxValues}).`,
          );
        for (let column: number = 0; column < row.length; ++column)
          row[column] = input.number();
        add();
      }
      if (!input.done())
        findings.push({
          path: "MOTION",
          reason: "More data follows the declared rows and was not read.",
        });
    },
    undefined,
    `Only the whole rows before it were read.`,
  );
  if (times.length === 0) return [];
  for (const track of tracks) track.times = times;
  return tracks;
}

/** One joint and the values of what its channels move. */
interface IMovedJoint {
  joint: IBvhJoint;
  translation: number[] | null;
  rotation: number[] | null;
  scale: number[] | null;
}
