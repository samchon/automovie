import type { AutoMovieArchetypeDesktopKeyboard } from "../../models/props/instrument/AutoMovieArchetypeDesktopKeyboard";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { keyboardLayout } from "../handheld-electronics/keyboardLayout";
import type { IKeyField } from "../handheld-electronics/IKeyField";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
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
  const layout = keyboardLayout<string>(size, build, field, palmRest);
  const { floor, middle, cap, home } = layout;
  return {
    pieces: {
      bottom: boxPiece([width, floor, depth], { matter: "plastic", at: [0, scaled<string>(0.5, floor), 0] }),
      board: {
        matter: "plastic",
        shape: {
          type: "extrusion",
          outer: rectangleOutline(width, depth),
          depth: layout.boardHeight,
          rectangularHoles: layout.openings,
          ...(recess === undefined ? {} : {
            holes: [rectangleOutline(recess.side, recess.side, { x: recess.x, y: recess.z })],
          }),
        },
        at: [0, layout.boardCentre, 0],
        turns: [{ axis: "x", degrees: 90 }],
      },
    },
    components: pressedKeys(
      { at: [0, minus(height, cap), middle], width: layout.width, depth: layout.depth },
      { height: cap, stroke: layout.stroke, edge: scaled<never>(EDGE, scaled<never>(build.gap, pitch)) },
      layout.keys.map((key) => ({
        name: key.name,
        control: `${key.name}Press`,
        site: key.site,
        x: key.x,
        z: key.z,
        width: key.width,
        depth: key.depth,
        face: { width: key.faceWidth, depth: key.faceDepth },
      })),
    ),
    sites: {
      keys: {
        at: [0, height, middle],
        surface: {
          type: "rectangle",
          width: minus(width, scaled<string>(2, margin)),
          depth: layout.depth,
        },
        matter: "plastic",
      },
      ...(home === undefined
        ? {}
        : {
            homeRow: {
              at: [home.x, height, home.z],
              surface: {
                type: "rectangle",
                width: home.width,
                depth: pitch,
              },
              matter: "plastic",
            } satisfies IObjectPart.ISite,
          }),
    },
  };
}
