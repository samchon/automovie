import {
  AutoMovieArchetypeDrinkware,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import {
  AutoMovieMotionHandling,
  AutoMovieMotionTouch,
} from "@automovie/motions";

import { adult, WOMAN } from "./adult";
import { beside, facing, frame, moment, rotated, stood } from "./frame";
import { FIRM, grasps } from "./grasps";
import { both, lives, shows } from "./shows";
import type { IWears } from "./shows";
import { stage, UNSTATED } from "./stage";
import type { IStaged } from "./stage";
import { ahead, walks } from "./walks";

/**
 * @todo The compiler has no build step that writes the position of a
 *   declaration. Once it has one, no example states a position.
 */
const location: IAutoMovieCompilerLocation = {
  file: "src/examples/mugBeat.ts",
  line: 69,
  column: 1,
};

/** Metres from the drinker to the front edge of the bench, and its size. */
const EDGE: number = 0.16;
const DEPTH: number = 0.635;
const HEIGHT: number = 0.92;

/**
 * The mug's place on the bench, where it also returns: just behind the edge and
 * beside the body, with the handle to the drinker's right. An adult of any size
 * brings it to the mouth without a step.
 */
const PLACE = beside(frame("bench", "top"), {
  x: -0.24,
  z: 0.06 - DEPTH / 2,
  turn: 180,
});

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
const SMILE: IWears = both({ mouthSmile: 0.4 });

/**
 * A tired person comes to a bench, drinks and sets the mug down with a smile.
 *
 * No act states where the hand goes. Each names the places that meet: the palm
 * and the handle, the mouth and the lip of the mug, the mug and the bench. The
 * compiler finds the body between them.
 */
export function mugBeat(): IStaged {
  const palm = frame("ana", "rightPalm");
  return stage({
    id: "mugBeat",
    location,
    people: [{ human: adult("ana", WOMAN), at: { x: 0, z: -1.6, facing: 0 } }],
    things: [
      {
        model: AutoMovieArchetypeTable.create(
          {
            id: "bench",
            location,
            kind: "workbench",
            height: HEIGHT,
            depth: DEPTH,
            mass: 52,
          },
          1,
        ),
        at: { x: 0, y: 0, z: EDGE + DEPTH / 2, facing: 0 },
        fixed: true,
      },
      {
        model: AutoMovieArchetypeDrinkware.create(
          {
            id: "mug",
            location,
            kind: "mug",
            wall: 0.004,
            handleLoop: 0.052,
            handleOpening: 0.03,
            handleDiameter: 0.012,
            mass: 0.31,
          },
          1,
        ),
        at: { x: -0.24, y: HEIGHT, z: EDGE + 0.06, facing: 180 },
        fixed: false,
      },
    ],
    statements: [
      ...lives("ana", location, [1.3, 9.4]),
      // Short, slow steps and little swing of the arms show how tired she is.
      ...walks({
        id: "walks",
        person: "ana",
        location,
        from: moment("start", 0.2),
        places: ahead({ x: 0, z: -1.6, facing: 0 }, 0, 4),
        seconds: 0.75,
        first: "left",
        arms: 9,
      }),
      AutoMovieMotionHandling.pickUp({
        id: "picks",
        location,
        from: moment("walks/end"),
        // She lifts it clear of the bench before it moves aside.
        support: { a: PLACE, b: facing(frame("mug")), clear: 0.08 },
        grip: {
          a: frame("ana", "rightPalm", { y: 0.02, z: 0.05 }),
          b: facing(frame("mug", "handle")),
          hold: FIRM,
        },
        arrives: SECONDS.reach,
        // The fingers take the weight before the mug leaves the bench.
        loads: 0.12,
        closes: grasps("ana", "right", "mug", ["Thumb", "Index", "Middle"]),
        holds: moment("puts/leaves"),
        carry: null,
        stays: null,
        stance: UNSTATED,
      }),
      AutoMovieMotionTouch.touch({
        id: "drinks",
        location,
        from: moment("picks/lifts"),
        ends: [
          {
            type: "rests",
            touch: {
              a: frame("ana", "mouth"),
              // Out of the rim is the lip's own `+Z`, and up is its `+Y`.
              b: rotated(frame("mug", "lip"), {
                x: 0,
                y: Math.SQRT1_2,
                z: Math.SQRT1_2,
                w: 0,
              }),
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
        stance: UNSTATED,
      }),
      AutoMovieMotionHandling.putDown({
        id: "puts",
        location,
        from: moment("drinks/leaves"),
        // The act `picks` holds the mug until it stands and is let go.
        grip: null,
        place: { a: PLACE, b: facing(frame("mug")), clear: 0.05 },
        arrives: SECONDS.lower,
        releases: 0.2,
        opens: null,
        returns: {
          end: palm,
          target: stood(palm, moment("walks/end")),
          arrives: SECONDS.leave,
          stance: UNSTATED,
        },
        stays: null,
        stance: UNSTATED,
      }),
      // The smile comes with the mug on its way down and goes with the hand.
      shows({
        id: "smiles",
        person: "ana",
        location,
        from: moment("puts/begin"),
        rows: [
          { after: 0, wears: {} },
          { after: moment("puts/contact"), wears: SMILE },
          { after: moment("puts/leaves"), wears: SMILE },
          { after: moment("puts/end"), wears: {} },
        ],
      }),
    ],
    end: moment("puts/end", 0.5),
  });
}
