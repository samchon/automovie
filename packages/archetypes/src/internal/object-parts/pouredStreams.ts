import { quotient } from "../authored-measures/quotient";
import type { IObjectPart } from "./IObjectPart";

/**
 * What runs out of an object through like openings and falls, an even share out of each.
 *
 * The channel `pouring` is a share of the greatest flow, 0 at rest. Each stream is fast to the
 * object and leaves along the `+Y` of its place. The author of the motion lowers what is left in
 * the object, since `filling` does not follow by itself.
 *
 * @param stream The greatest flow of all together, cubic metres each second, the speed at which
 *   it leaves, metres per second, how far it falls, metres, and its look.
 * @param places Where it leaves, by the name of the drawn piece.
 * @param total Number of outlets once any counted groups are expanded.
 */
export function pouredStreams(
  stream: {
    readonly flow: number;
    readonly speed: number;
    readonly falls: number;
  } & Pick<IObjectPart.IPiece, "color" | "roughness">,
  places: Readonly<Record<string, IObjectPart.IPlaced & Pick<IObjectPart.IPiece, "mount">>>,
  total?: IObjectPart.Measure,
): {
  readonly pieces: Readonly<Record<string, IObjectPart.IPiece>>;
  readonly outputs: NonNullable<IObjectPart["outputs"]>;
  readonly channels: NonNullable<NonNullable<IObjectPart["rig"]>["channels"]>;
} {
  const { flow, speed, falls, ...look } = stream;
  const names: readonly string[] = Object.keys(places);
  return {
    pieces: Object.fromEntries(
      Object.entries(places).map(([name, place]): readonly [string, IObjectPart.IPiece] => [
        name,
        {
          ...place,
          ...look,
          matter: "food",
          drawn: true,
          // A stand-in, of which only the place and the look are read.
          shape: { type: "box", width: STAND_IN, height: STAND_IN, depth: STAND_IN },
        },
      ]),
    ),
    outputs: names.map((part) => ({
      channel: "pouring",
      factor: quotient<string>(flow, total ?? names.length),
      to: { type: "stream", part, speed, falls },
    })),
    channels: [{ id: "pouring", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
  };
}

/** The sides of the box that stands for a stream, metres. */
const STAND_IN = 0.001;
