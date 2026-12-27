import type {
  IAutoMovieExportError,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { packTrack } from "../../delivery/track/packTrack";
import { prepareTrack } from "../../delivery/track/prepareTrack";

/** What a file makes of one channel that is observed at given instants. */
interface IWrittenTake {
  readonly take: IAutoMovieFilmDeliveryCapture.ITake;
  readonly channels: readonly IAutoMovieFilmDeliveryPlan.IChannel[];
  /** Kind and value of each finding of the writer. */
  readonly told: readonly (readonly [IAutoMovieExportError["kind"], IAutoMovieExportError["value"]])[];
}

/** Write one channel of node 0 of a file, from its first key to its last. */
export function createTake(
  channel: Omit<IAutoMovieExportSource.IChannel, "source">,
  instants: readonly number[],
  sample: (time: number) => readonly number[],
): IWrittenTake {
  const own: IAutoMovieExportSource.IChannel = { ...channel, source: ["model", "rig"] };
  const path: string[] = ["move", "model", "rig", channel.path];
  const property = channel.path as "translation" | "rotation" | "scale" | "weights";
  const binding: IAutoMovieFilmDeliveryPlan.IBinding = { type: "node", node: 0, property, entryId: "move", path };
  const told: [IAutoMovieExportError["kind"], IAutoMovieExportError["value"]][] = [];
  const tell = ({ kind, value }: IAutoMovieExportError): void => {
    told.push([kind, value]);
  };
  const read: ReturnType<typeof prepareTrack> = prepareTrack({
    channel: own, binding, tell, snapshot: false, scene: null, aspect: null,
    target: { format: "glb", recipient: "reader", extensions: [], influences: 4 },
  });
  const row = (time: number): Float64Array => {
    const value: Float64Array | null = read!(sample(time));
    assert.ok(value);
    return value;
  };
  const packed: IAutoMovieFilmDeliveryCapture.Packing = packTrack({
    channel: own, binding, tell, keys: own.times, read: row, editorial: false,
    rate: (time, side): ArrayLike<number> => own.derivative!(time, side),
  });
  assert.ok(packed.type === "packed");
  const { channels, keys } = packed;
  return {
    channels,
    told,
    take: {
      segment: {
        entryId: "move", output: [0, 1], source: null, origin: 0,
        probes: instants.map((second): IAutoMovieFilmDeliveryPlan.IProbe => ({ second, channels: [path] })),
      },
      prefix: ["clip", "move"], snapshot: false, start: own.times[0]!, instants,
      rows: instants.map((time): Float64Array[] => [row(time)]),
      tracks: [{
        law: { path: own.path, source: own.source, interpolation: own.interpolation, times: keys },
        metric: property === "rotation" ? "angle-rad" : property === "translation" ? "position-m" : property === "scale" ? "scale" : "weight",
        measure: property === "rotation" ? "turn" : property === "translation" ? "distance" : "component",
        channels,
      }],
    },
  };
}
