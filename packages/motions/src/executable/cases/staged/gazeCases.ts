import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieFrameOffset, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { sum } from "../../../internal/statement/sum";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionReach } from "../../../primitives/target/AutoMovieMotionReach";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { AXES } from "./AXES";
import { GROUND } from "./GROUND";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { promised } from "./promised";
import { standsStill } from "./standsStill";

/**
 * A look brings the eyes to the target first, and what follows them settles after. A target
 * that the eyes reach alone leaves the head, and one far aside brings the trunk. A cued look
 * waits for the time of reaction. The eyes of who aims are on the target before the movement
 * begins and stay there until it is done, longer before with more skill.
 */
export function gazeCases(): readonly IStagedCase[] {
  return [
    // Who knows what is behind turns to it without a cue.
    look("known-place", { degrees: 120, waits: 0, head: 25, trunk: 85 }),
    look("over-shoulder", { degrees: 120, waits: 0, head: 30, trunk: 90 }),
    look("eyes-20", { degrees: 20, waits: 0, head: null, trunk: null }),
    look("head-80", { degrees: 80, waits: REACTION.seen, head: 30, trunk: null }),
    look("cued-seen", { degrees: 120, waits: REACTION.seen, head: 25, trunk: 85 }),
    look("cued-signal", { degrees: 120, waits: REACTION.heard, head: 25, trunk: 85 }),
    ...(["novice", "elite"] as const).map((level): IStagedCase => ({
      name: `gaze-quiet-eye-${level}`,
      stage: (person) => {
        const placed: IPlacedModel = placePerson({ id: "a", person, at: ORIGIN });
        return { seconds: 3.2, bodies: [GROUND, placed.body], declarations: [placed.declaration], statements: aims("a", ORIGIN, QUIET_EYE[level]) };
      },
    })),
    {
      name: "gaze-quiet-eye-skill",
      stage: (person) => {
        const [novice, elite] = [{ x: -0.9, y: 0, z: 0 }, { x: 0.9, y: 0, z: 0 }];
        const people = [placePerson({ id: "novice", person, at: novice }), placePerson({ id: "elite", person, at: elite })];
        return {
          seconds: 3.2, bodies: [GROUND, ...people.map(({ body }) => body)], declarations: people.map(({ declaration }) => declaration),
          statements: [
            ...aims("novice", novice, QUIET_EYE.novice), ...aims("elite", elite, QUIET_EYE.elite),
            promised("the novice still looks ahead", here(), at("eliteEyes/arrival"),
              { type: "coordinate", coordinate: { body: "novice", of: "leftEye", axis: "twist" } }, { least: 0, most: 0 }),
          ],
        };
      },
    },
  ];
}

/** Which parts follow the eyes, and how far each may stay behind the target, degrees. */
interface ILook {
  /** Degrees by which the target is to the left. */
  readonly degrees: number;

  /** Seconds before the eyes set out. */
  readonly waits: number;

  /** `null`, the head keeps still. */
  readonly head: number | null;

  /** `null`, the trunk does not turn for it. */
  readonly trunk: number | null;
}

/** Look to a place, stay there, and look ahead again. */
function look(name: string, { degrees, waits, head, trunk }: ILook): IStagedCase {
  return {
    name: `gaze-look-${name}`,
    stage: (person) => {
      const placed: IPlacedModel = placePerson({ id: "a", person, at: ORIGIN });
      const target: IAutoMovieFrameOffset = aside(ORIGIN, degrees);
      const from = at(STAGE_START.id, waits);
      const leaves = at(STAGE_START.id, waits + 1.9);
      /** A part whose joints turn it toward a place, and then ahead again. */
      const follows = (part: string, joints: readonly string[], axes: readonly string[], within: number, arrives: number): readonly IAutoMovieStagingGroup[] => {
        const act = { location: here(), frame: onPart("a", part), axis: AXES.ahead, by: joints.flatMap((of) => axes.map((axis) => ({ body: "a", of, axis }))) };
        return [
          AutoMovieMotionReach.look({ ...act, id: part, from, toward: target, within, arrives, lasts: leaves }),
          AutoMovieMotionReach.look({ ...act, id: `${part}Back`, from: leaves, toward: aside(ORIGIN, 0), within: 3, arrives: 0.4, lasts: 0 }),
        ];
      };
      const stands = { type: "distance" as const, from: GROUND_TOP, to: onPart("a"), along: AXES.up };
      return {
        seconds: waits + 2.5, bodies: [GROUND, placed.body], declarations: [placed.declaration],
        statements: [
          standsStill("a", here()),
          AutoMovieMotionAttention.eyes({ body: "a", id: "eyes", location: here(), from, toward: target, arrives: trunk === null && head === null ? 0.1 : 0.45, lasts: leaves }),
          AutoMovieMotionAttention.eyes({ body: "a", id: "eyesBack", location: here(), from: leaves, toward: aside(ORIGIN, 0), arrives: 0.4, lasts: 0 }),
          ...(head === null
            ? [promised("the head keeps still", here(), during(from, leaves), {
              type: "angle", a: held(onPart("a", "head"), STAGE_START), axisA: AXES.ahead, b: onPart("a", "head"), axisB: AXES.ahead,
            }, { most: 1 })]
            : follows("head", ["neck", "head"], ["flexion", "abduction", "twist"], head, 0.5)),
          ...(trunk === null ? [] : [
            ...follows("chest", ["spine", "chest"], ["twist"], trunk, 0.7),
            // It turns to the left, so the right shoulder comes ahead of the left one.
            promised("the trunk turns with it", here(), at("chest/arrival"), {
              type: "angle", a: { type: "world" }, axisA: AXES.left, b: onPart("a", "chest"), axisB: AXES.left, about: AXES.up,
            }, { least: 10 }),
          ]),
          ...(waits === 0 ? [] : [promised("the eyes wait for the cue", here(), during(STAGE_START, from),
            { type: "coordinate", coordinate: { body: "a", of: "leftEye", axis: "twist" } }, { least: 0, most: 0 })]),
          promised("it ends standing", here(), at("eyesBack/end"), stands, { least: 0.97 * placed.height }),
        ],
      };
    },
  };
}

/** A hand that goes to a place while the eyes have been on the target for some seconds. */
function aims(person: string, place: IAutoMovieVector3, lead: number): readonly IAutoMovieStagingStatement[] {
  const palm = onPart(person, "rightPalm");
  const approach = at(STAGE_START.id, 1.5);
  const reaches = { location: here(), end: palm, stance: UNSTATED };
  const target = shifted(worldAt({ x: place.x, y: 0, z: place.z }), { x: -0.15, y: 1.35, z: 0.45 });
  return [
    standsStill(person, here()),
    AutoMovieMotionAttention.eyes({ body: person, id: `${person}Eyes`, location: here(), from: at(`${person}Reaches/begin`, sum({ value: lead, factor: -1 }, -0.1)), toward: target, arrives: 0.1, lasts: at(`${person}Reaches/end`) }),
    AutoMovieMotionReach.bring({ ...reaches, id: `${person}Reaches`, from: approach, target, arrives: 0.8, stays: 0.3 }),
    AutoMovieMotionReach.bring({ ...reaches, id: `${person}Releases`, from: at(`${person}Reaches/end`), target: held(palm, STAGE_START), arrives: 0.4 }),
  ];
}

/** A place 3 m from a person who faces +Z, at eye height and by some degrees to the left. */
function aside({ x, z }: IAutoMovieVector3, degrees: number): IAutoMovieFrameOffset {
  const way: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotatedBy("y", degrees), { x: 0, y: 1.6, z: 3 });
  return worldAt({ x: x + way.x, y: way.y, z: z + way.z });
}

/**
 * Mean seconds until somebody answers what is seen or heard.
 *
 * @reference [Woods et al. 2015](https://doi.org/10.3389/fnhum.2015.00131): tables 1 and 2, visual simple reaction time.
 * @reference [Shelton and Kumar 2010](https://doi.org/10.4236/nm.2010.11004): section 4, auditory simple reaction time.
 */
const REACTION = { seen: 0.213, heard: 0.183 } as const;

/**
 * Seconds for which the eyes are on the target before a free throw begins.
 *
 * @reference [Vickers 1996](https://doi.org/10.1037/0096-1523.22.2.342): J Exp Psychol Hum Percept Perform 22:342, quiet eye duration of near-expert and expert basketball free-throw shooters.
 */
const QUIET_EYE = { novice: 0.357, elite: 0.972 } as const;
