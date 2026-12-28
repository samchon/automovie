import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IKeyField } from "../handheld-electronics/IKeyField";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import { boardStrips } from "./boardStrips";
import { pressedKeys } from "./pressedKeys";

type Measure = IObjectPart.Measure;

/** Part of a cap's gap to which high detail works its edges. */
const EDGE: number = 0.25;

/**
 * The deck of a keyboard, lying on the origin with its typing edge toward `+Z`: a floor, the
 * board round the blocks of keys, and the caps, whose tops lie at its height.
 *
 * @param size Its width, depth and height, and the margin before the keys, metres.
 * @param build Its floor, how proud the caps stand, their stroke, the gaps and the pitch.
 * @param field The keys, laid in pitches.
 * @param palmRest Depth of the strip that lies before the margin, metres.
 * @param recess A square opening of the board behind the keys, by its middle and its side.
 */
export function keyboardDeck(
  size: Readonly<Record<"width" | "depth" | "height" | "margin", Measure>>,
  build: AutoMovieArchetypeDesktopKeyboard.IBuild,
  field: IKeyField,
  palmRest: Measure = 0,
  recess?: Readonly<Record<"x" | "z" | "side", Measure>>,
): Pick<IObjectPart, "pieces"> & Required<Pick<IObjectPart, "components" | "sites">> {
  const { width, depth, height, margin } = size;
  const { pitch } = build;
  const minus = (left: Measure, right: Measure): Measure => difference<string>(left, right);
  const plus = (left: Measure, right: Measure): Measure => sum<string>(left, right);
  const half = (value: Measure): Measure => scaled<string>(0.5, value);

  const floor: Measure = scaled<string>(build.floor, height);
  const top: Measure = scaled<string>(1 - build.proud, height);
  const cap: Measure = scaled<string>(1 - build.floor - build.room * build.press, height);
  const middle: Measure = minus(half(depth), plus(plus(margin, palmRest), 0.5 * field.depth * pitch));
  const row = (value: number): Measure => plus(middle, value * pitch);
  const [left, right] = [scaled<string>(-1, half(width)), half(width)] as const;
  const [back, front] = [scaled<string>(-1, half(depth)), half(depth)] as const;
  const [first, last] = [row(-0.5 * field.depth), row(0.5 * field.depth)] as const;

  /** A piece of the board over the floor. */
  const strip = (x0: Measure, x1: Measure, z0: Measure, z1: Measure): IObjectPart.IPiece =>
    boxPiece([minus(x1, x0), minus(top, floor), minus(z1, z0)], {
      matter: "plastic",
      at: [half(plus(x0, x1)), half(plus(floor, top)), half(plus(z0, z1))],
    });
  const strips: IObjectPart.IPiece[] = [strip(left, right, last, front)];
  if (recess === undefined) strips.push(strip(left, right, back, first));
  else {
    const reach: Measure = half(recess.side);
    const [x0, x1] = [minus(recess.x, reach), plus(recess.x, reach)] as const;
    const [z0, z1] = [minus(recess.z, reach), plus(recess.z, reach)] as const;
    strips.push(
      strip(left, x0, back, first),
      strip(x1, right, back, first),
      strip(x0, x1, back, z0),
      strip(x0, x1, z1, first),
    );
  }
  for (const each of boardStrips(field))
    strips.push(
      strip(
        each.left === null ? left : each.left * pitch,
        each.right === null ? right : each.right * pitch,
        row(each.from),
        row(each.to),
      ),
    );

  // A typist's fingers rest on and reach along the home row from `a` to `;`.
  const [a, semicolon] = ["a", ";"].map((site) => field.keys.find((key) => key.site === site));
  return {
    pieces: {
      bottom: boxPiece([width, floor, depth], { matter: "plastic", at: [0, half(floor), 0] }),
      ...Object.fromEntries(strips.map((piece, index) => [`board${index + 1}`, piece])),
    },
    components: pressedKeys(
      { at: [0, minus(height, cap), middle], width: field.width * pitch, depth: field.depth * pitch },
      { height: cap, stroke: scaled<string>(build.press, height), edge: EDGE * build.gap * pitch },
      field.keys.map((key) => ({
        name: key.name,
        control: `${key.name}Press`,
        site: key.site,
        x: key.x * pitch,
        z: key.row * pitch,
        width: (key.width - build.gap) * pitch,
        depth: (key.depth - build.gap) * pitch,
      })),
    ),
    sites: {
      keys: {
        at: [0, height, middle],
        surface: {
          type: "rectangle",
          width: minus(width, scaled<string>(2, margin)),
          depth: field.depth * pitch,
        },
        matter: "plastic",
      },
      ...(a === undefined || semicolon === undefined
        ? {}
        : {
            homeRow: {
              at: [0.5 * (a.x + semicolon.x) * pitch, height, row(a.row)],
              surface: {
                type: "rectangle",
                width: (semicolon.x - a.x + 1) * pitch,
                depth: pitch,
              },
              matter: "plastic",
            } satisfies IObjectPart.ISite,
          }),
    },
  };
}
