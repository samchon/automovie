import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { heldAt } from "../stage-prop-parts/heldAt";
import type { IHandgunSizes } from "./IHandgunSizes";
import { gunTrigger } from "./gunTrigger";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Estimated density of a magazine's thin steel box over its whole outside, kg/m³. */
const MAGAZINE: number = 1000;

/** How high the drawn sights stand over the slide, and the cut of the slide's edges, metres. */
const SIGHT: number = 0.0035;
const EDGE: number = 0.0015;

/**
 * A self-loading pistol on the base of its grip, the backstrap at `z = 0`.
 *
 * The grip is open round the magazine, which draws out of it once its release is pressed. The
 * slide lies over the barrel with both sights and leaves a port over the breech in its right
 * wall. The raised stop holds a slide that is all the way back.
 *
 * @param load The mass of its rounds, kilograms; omission leaves the magazine empty.
 */
export function pistolPart(
  size: IHandgunSizes,
  build: AutoMovieArchetypeHandgun.IBuild,
  load: Measure | undefined,
): IObjectPart {
  const { slide, grip, rail, well, sheet } = build;
  const { length, height, width, gripDepth } = size;
  const tall: Measure = less(height, slide.height);
  const middle: Measure = times(0.5, tall);
  const hand: Measure = times(0.5, gripDepth);
  const line: Measure = less(height, build.bore);
  const breech: Measure = less(slide.face, slide.behind);
  const half: Measure = times(0.5, width);
  const barrelLength: Measure = less(length, slide.face);
  const trigger = gunTrigger(
    { y: less(tall, build.trigger.drop), z: size.triggerReach },
    size.triggerTravel,
    build.trigger,
  );

  const inner: Measure = less(grip, times(2, well));
  const deep: Measure = less(gripDepth, times(2, well));
  const steel = { matter: "steel", on: "slide" } as const;
  // The barrel's top lies under the slide's roof, and its sides between the slide's walls.
  const roof: Measure = less(build.bore, build.barrel);
  const side: Measure = less(slide.height, roof);
  const wall: Measure = less(half, build.barrel);
  const beside = (x: 1 | -1, from: Measure, long: Measure): IObjectPart.IPiece =>
    boxPiece([wall, side, long], {
      ...steel,
      at: [
        times(times(0.5, x), plus(half, build.barrel)),
        plus(tall, times(0.5, side)),
        plus(less(from, slide.behind), times(0.5, long)),
      ],
    });
  const bar = (from: Measure, long: Measure): Measure => plus(from, times(0.5, long));
  const railLength: Measure = less(length, plus(plus(slide.behind, rail.short), gripDepth));
  const magazine = { matter: "steel", on: "magazineDrop" } as const;
  return {
    pieces: {
      gripLeft: boxPiece([well, tall, gripDepth], {
        matter: "plastic",
        at: [times(0.5, less(grip, well)), middle, hand],
      }),
      gripRight: boxPiece([well, tall, gripDepth], {
        matter: "plastic",
        at: [times(-0.5, less(grip, well)), middle, hand],
      }),
      backStrap: boxPiece([inner, tall, well], {
        matter: "plastic",
        at: [0, middle, times(0.5, well)],
      }),
      frontStrap: boxPiece([inner, tall, well], {
        matter: "plastic",
        at: [0, middle, less(gripDepth, times(0.5, well))],
      }),
      magazine: boxPiece([inner, tall, deep], {
        ...magazine,
        kgPerM3: MAGAZINE,
        at: [0, middle, hand],
      }),
      ...(load !== undefined
        ? {
            rounds: boxPiece([less(inner, times(2, sheet)), less(tall, times(2, sheet)), less(deep, times(2, sheet))], {
              ...magazine,
              kg: load,
              at: [0, middle, hand],
            }),
          }
        : {}),
      frame: boxPiece([grip, rail.height, railLength], {
        matter: "plastic",
        at: [0, less(tall, times(0.5, rail.height)), bar(gripDepth, railLength)],
      }),
      barrel: rodPiece(build.barrel, barrelLength, {
        matter: "steel",
        bore: times(0.5, build.calibre),
        at: [0, line, bar(breech, barrelLength)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
      }),
      slide: {
        ...boxPiece([width, roof, length], {
          ...steel,
          at: [0, less(height, times(0.5, roof)), bar(times(-1, slide.behind), length)],
        }),
        drawing: sighted(size, roof, slide.sight),
      },
      "slide-left": beside(1, 0, length),
      "slide-rear": beside(-1, 0, slide.face),
      "slide-fore": beside(-1, plus(slide.face, slide.port), less(length, plus(slide.face, slide.port))),
      "breech-block": boxPiece([times(2, build.barrel), side, slide.face], {
        ...steel,
        at: [0, plus(tall, times(0.5, side)), less(times(0.5, slide.face), slide.behind)],
      }),
      ...trigger.pieces,
    },
    moves: {
      ...trigger.moves,
      slide: {
        type: "slide",
        at: [0, line, less(slide.pinch, slide.behind)],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        range: [0, slide.rack],
      },
      magazineDrop: {
        type: "slide",
        at: [0, 0, hand],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        range: [0, tall],
      },
    },
    sites: {
      ...trigger.sites,
      grip: bodyGrip([0, middle, hand], "y-z", tall, hand, { matter: "plastic" }),
      slide: {
        ...steel,
        // Taken from above, the thumb toward the shooter.
        at: [0, less(height, times(0.5, slide.height)), less(slide.pinch, slide.behind)],
        turn: tilted("y", 90),
        surface: { type: "span", length: slide.pinch, radius: half },
      },
      sight: {
        ...steel,
        at: [0, height, less(slide.sight, slide.behind)],
        surface: { type: "point" },
      },
      frontSight: {
        ...steel,
        at: [0, height, plus(less(slide.sight, slide.behind), size.sightRadius)],
        surface: { type: "point" },
      },
      mouth: {
        at: [0, line, less(length, slide.behind)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: times(0.5, build.calibre) },
      },
      chamber: {
        at: [0, line, breech],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "round", radius: times(0.5, build.calibre) },
      },
      ejection: {
        at: [times(-1, half), line, plus(less(breech, slide.rack), times(0.5, slide.port))],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "rectangle", width: slide.port, depth: side },
      },
      magazine: {
        at: [0, 0, hand],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width: inner, depth: deep },
      },
      magazineDrop: {
        ...magazine,
        at: [0, 0, hand],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width: inner, depth: deep },
      },
    },
    rig: {
      channels: ["magazineRelease", "slideStop"].map((id) => ({
        id,
        unit: "share",
        range: { least: 0, most: 1 },
        rest: 0,
      })),
      couplings: [
        heldAt("magazineDrop", 0, { of: "magazineRelease", least: 0, most: 0 }),
        heldAt("slide", slide.rack, { of: "slideStop", least: 1, most: 1 }),
      ],
    },
  };
}

/** The slide's roof with cut edges, and on it a sight at each end of the line of aim. */
function sighted(
  { width, length, sightRadius }: IHandgunSizes,
  roof: Measure,
  rear: number,
): IObjectPart.IPiece["drawing"] {
  const sight = (wide: number, z: Measure) => ({
    form: AutoMovieArchetypeSketch.bevel<string>({ width: wide, height: times(2, SIGHT), depth: 0.003, inset: 0.0003 }),
    offset: { x: 0, y: less(times(0.5, roof), SIGHT), z: less(z, times(0.5, length)) },
  });
  return AutoMovieArchetypeSketch.group<string>([
    {
      form: AutoMovieArchetypeSketch.bevel<string>({ width, height: less(roof, SIGHT), depth: length, inset: EDGE }),
      offset: { x: 0, y: times(-0.5, SIGHT), z: 0 },
    },
    sight(0.016, rear),
    sight(0.0036, plus(rear, sightRadius)),
  ]);
}
