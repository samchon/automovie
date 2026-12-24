import type { IAutoMovieTrack, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../../services/AutoMovieKinematicsClipFitting";
import type { IRecordedChain } from "./IRecordedChain";

/** Record a chain as a file would, with links `root` and `link-0` on. */
export function recordChain({ lengths, turn, place, seconds, rate, interpolation }: IRecordedChain): Pick<AutoMovieKinematicsClipFitting.IProps, "clip" | "links"> {
  const times: readonly number[] = Array.from({ length: Math.round(seconds * rate) + 1 }, (_, index) => index / rate);
  const rest = (translation: IAutoMovieVector3): IAutoMovieTransform => ({ translation, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } });
  const track = (node: string, path: "translation" | "rotation", row: (second: number) => readonly number[]): IAutoMovieTrack => ({
    channel: { kind: "node", node, path }, times: [...times], interpolation,
    values: times.flatMap((time) => {
      const values: readonly number[] = row(time);
      if (interpolation === "linear") return values;
      const step: number = 1e-6;
      const after: readonly number[] = row(time + step);
      const rates: readonly number[] = row(time - step).map((value, index) => (after[index]! - value) / (2 * step));
      return [...rates, ...values, ...rates];
    }),
  });
  return {
    clip: {
      id: "chain", name: null, duration: times.at(-1)!, loop: "none",
      tracks: [
        track("root", "translation", (second) => {
          const { x, y, z } = place(second);
          return [x, y, z];
        }),
        ...lengths.map((_, link) => track(`link-${link}`, "rotation", (second) => {
          const { x, y, z, w } = turn(link, second);
          return [x, y, z, w];
        })),
      ],
    },
    links: [
      { id: "root", parent: null, rest: rest({ x: 0, y: lengths.reduce((sum, length) => sum + length, 0), z: 0 }) },
      ...lengths.map((_, link) => ({
        id: `link-${link}`, parent: link ? `link-${link - 1}` : "root", rest: rest({ x: 0, y: link ? -lengths[link - 1]! : 0, z: 0 }),
      })),
    ],
  };
}
