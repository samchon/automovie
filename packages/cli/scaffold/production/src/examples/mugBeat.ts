import {
  AutoMovieArchetypeDrinkware,
  AutoMovieArchetypePart,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import {
  AUTO_MOVIE_MOTION_UNSTATED,
  AutoMovieMotionExpression,
  AutoMovieMotionFrame,
  AutoMovieMotionGrip,
  AutoMovieMotionHandling,
  AutoMovieMotionTouch,
} from "@automovie/motions";

import { adult, WOMAN } from "./adult";
import { FIRM } from "./holds";
import { lives } from "./lives";
import { both, type IShown, rest } from "./postures";
import { type ISpot, type IStaged, stage } from "./stage";
import { walks } from "./walks";

const { beside, facing, held, moment, on, turned } = AutoMovieMotionFrame;

/** Metres from the drinker to the front edge of the bench, and its size. */
const EDGE: number = 0.16;
const DEPTH: number = 0.635;
const HEIGHT: number = 0.92;

/** Static friction of the ceramic mug on the wooden workbench. Chosen, not measured: enough that it does not slide as it is set down. */
const BENCH_FRICTION: number = 0.5;

/**
 * How long an adult reaches for a cup, brings it to the mouth, drinks, takes it
 * down and draws the hand back, in seconds: the means of twenty healthy people
 * in Alt Murphy et al. 2006, table 2 (doi:10.1186/1743-0003-3-18).
 */
const SECONDS = {
  reach: 1.21,
  raise: 1.15,
  drink: 1.71,
  lower: 1.77,
  leave: 1,
} as const;

/** A polite smile, which leaves the eyes alone. */
const SMILE: IShown = both({ mouthSmile: 0.4 });

/**
 * A tired person comes to a bench, drinks and sets the mug down with a smile.
 *
 * No act states where the hand goes. Each names the places that meet: the palm
 * and the handle, the mouth and the lip of the mug, the mug and the bench. The
 * compiler finds the body between them.
 */
export function mugBeat({
  depth = DEPTH,
  height = HEIGHT,
  at = { x: 0, y: 0, z: EDGE + depth / 2, facing: 0 },
}: {
  readonly depth?: number;
  readonly height?: number;
  readonly at?: ISpot & { readonly y: number };
} = {}): IStaged {
  // The mug stands six centimetres behind the front edge, handle to the drinker's right.
  const place = beside(
    on("bench", "top"),
    { x: -0.24, z: 0.06 - depth / 2 },
    turned("y", 180),
  );
  const palm = on("ana", "rightPalm");
  return stage({
    id: "mugBeat",
    people: [{ human: adult("ana", WOMAN), at: { x: 0, z: -1.6, facing: 0 } }],
    things: [
      {
        model: AutoMovieArchetypePart.model(
          "bench",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeTable.part({
              kind: "workbench",
              height,
              depth,
              mass: 52,
            }),
          ),
        ),
        at,
        fixed: true,
      },
      {
        model: AutoMovieArchetypePart.model(
          "mug",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypeDrinkware.part({
              kind: "mug",
              wall: 0.004,
              handleLoop: 0.052,
              handleOpening: 0.03,
              handleDiameter: 0.012,
              kg: 0.31,
            }),
          ),
        ),
        at: place,
        fixed: false,
      },
    ],
    statements: [
      ...lives("ana", [1.3, 9.4]),
      // Short, slow steps and little swing of the arms show how tired she is.
      walks({
        id: "walks",
        person: "ana",
        from: moment("start", 0.2),
        places: [{ z: 0.4 }, { z: 0.8 }, { z: 1.2 }, { z: 1.6 }],
        seconds: 0.75,
        first: "left",
        arms: { swings: 0.16 },
      }),
      AutoMovieMotionHandling.pickUp({
        id: "picks",
        from: moment("walks/end"),
        // She lifts it clear of the bench before it moves aside.
        support: {
          a: place,
          b: facing(on("mug")),
          clear: 0.08,
          friction: BENCH_FRICTION,
        },
        grip: {
          // Chosen: the handle lies before the palm, near the roots of the fingers that close on it.
          a: beside(palm, { y: 0.02, z: 0.05 }),
          b: facing(on("mug", "grip")),
          hold: FIRM,
        },
        arrives: SECONDS.reach,
        // Chosen: the fingers take the weight for a moment before the mug leaves the bench.
        loads: 0.12,
        // Each digit closes until it touches the mug. The numbers are chosen, not measured.
        closes: AutoMovieMotionGrip.closes({
          ...AutoMovieMotionGrip.CUPPED,
          body: "ana",
          side: "right",
          on: "mug",
          digits: ["Thumb", "Index", "Middle"],
          // Metres by which the flesh gives, and about a finger's thickness.
          depth: 0.002,
          spread: 0.015,
          // The digits begin to open a little before the hold ends, and still touch just after it.
          parts: { begins: 0.15, solid: 0.05 },
        }),
        holds: moment("puts/leaves"),
        carry: null,
        stays: null,
        stance: AUTO_MOVIE_MOTION_UNSTATED,
      }),
      AutoMovieMotionTouch.touch({
        id: "drinks",
        from: moment("picks/lifts"),
        ends: [
          {
            type: "rests",
            touch: {
              a: on("ana", "mouth"),
              // Out of the rim is the lip's own `+Z`, and up is its `+Y`.
              b: beside(
                on("mug", "lip"),
                {},
                { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2, w: 0 },
              ),
              // The mug is tipped toward her, as far as it takes to drink.
              hold: {
                ...FIRM,
                turnX: { type: "bounded", least: 25, most: 45 },
                turnZ: { type: "bounded", least: -20, most: 20 },
              },
            },
            strokes: null,
            shape: null,
            returns: null,
          },
        ],
        arrives: SECONDS.raise,
        lasts: SECONDS.drink,
        stance: AUTO_MOVIE_MOTION_UNSTATED,
      }),
      AutoMovieMotionHandling.putDown({
        id: "puts",
        from: moment("drinks/leaves"),
        // The act `picks` holds the mug until it stands and is let go.
        grip: null,
        place: {
          a: place,
          b: facing(on("mug")),
          clear: 0.05,
          friction: BENCH_FRICTION,
        },
        arrives: SECONDS.lower,
        releases: 0.2,
        opens: null,
        returns: {
          end: palm,
          target: held(palm, moment("walks/end")),
          arrives: SECONDS.leave,
          stance: AUTO_MOVIE_MOTION_UNSTATED,
        },
        stays: null,
        stance: AUTO_MOVIE_MOTION_UNSTATED,
      }),
      // The smile comes with the mug on its way down and goes with the hand.
      AutoMovieMotionExpression.play({
        id: "smiles",
        body: "ana",
        from: moment("puts/begin"),
        pace: { type: "keyed" },
        keys: [
          { when: 0, shows: rest(SMILE) },
          { when: moment("puts/contact"), shows: SMILE },
          { when: moment("puts/leaves"), shows: SMILE },
          { when: moment("puts/end"), shows: rest(SMILE) },
        ],
      }),
    ],
    end: moment("puts/end", 0.5),
  });
}
