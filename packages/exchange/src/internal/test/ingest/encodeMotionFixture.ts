import type {
  IMotionFixture,
  IMotionFixtureNode,
  IMotionFixtureTrack,
} from "./createMotionFixture";
import { encodeGlbFixture } from "./encodeGlbFixture";

const WIDTHS: Record<IMotionFixtureTrack["path"], [string, number]> = {
  translation: ["VEC3", 3],
  rotation: ["VEC4", 4],
  scale: ["VEC3", 3],
  weights: ["SCALAR", 1],
};

/** Encodes a skinless animation as GLB, with FLOAT samplers. */
export function encodeMotionFixture(
  { nodes, tracks }: Pick<IMotionFixture, "nodes" | "tracks">,
  root: Record<string, unknown> = {},
): Uint8Array {
  const numbers: number[] = [];
  const accessors: object[] = [];
  const bufferViews: object[] = [];
  function accessor(values: readonly number[], type: string, width: number): number {
    bufferViews.push({
      buffer: 0,
      byteOffset: numbers.length * 4,
      byteLength: values.length * 4,
    });
    accessors.push({
      bufferView: bufferViews.length - 1,
      componentType: 5126,
      count: values.length / width,
      type,
    });
    numbers.push(...values);
    return accessors.length - 1;
  }
  const samplers: object[] = [];
  const channels: object[] = tracks.map(
    (
      { node, path, times, values, interpolation }: IMotionFixtureTrack,
      index: number,
    ): object => {
      samplers.push({
        input: accessor(times, "SCALAR", 1),
        output: accessor(values, ...WIDTHS[path]),
        ...(interpolation === undefined ? {} : { interpolation }),
      });
      return { sampler: index, target: { node, path } };
    },
  );
  const bin: Uint8Array = new Uint8Array(new Float32Array(numbers).buffer);
  return encodeGlbFixture(
    JSON.stringify({
      asset: { version: "2.0" },
      nodes: nodes.map((node: IMotionFixtureNode): object => ({
        ...node,
        children: node.children.length === 0 ? undefined : node.children,
      })),
      buffers: [{ byteLength: bin.byteLength }],
      bufferViews,
      accessors,
      animations: [{ name: "Walk", samplers, channels }],
      ...root,
    }),
    bin,
  );
}
