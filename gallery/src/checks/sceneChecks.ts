import type { AutoMovieCompiler } from "@automovie/compiler";

import { SCENES } from "../scenes/SCENES";
import type { IScene } from "../scenes/structures/IScene";
import { TakeCompute } from "../takes/package/TakeCompute";
import { checkAnimalDraft } from "./checkAnimalDraft";
import { checkBalanceScene } from "./checkBalanceScene";
import { checkBracedAidWalk } from "./checkBracedAidWalk";
import { checkBreakaway } from "./checkBreakaway";
import { checkChariotDrive } from "./checkChariotDrive";
import { checkColumnToSquare } from "./checkColumnToSquare";
import { checkDigitContacts } from "./checkDigitContacts";
import { checkDrivingScrew } from "./checkDrivingScrew";
import { checkEntityMotion } from "./checkEntityMotion";
import { checkEverydayScenes } from "./checkEverydayScenes";
import { checkFarewellScene } from "./checkFarewellScene";
import { checkHumanMotion } from "./checkHumanMotion";
import { checkKickboxingRound } from "./checkKickboxingRound";
import { checkKitchenStir } from "./checkKitchenStir";
import { checkLowTableScramble } from "./checkLowTableScramble";
import { checkMartialForms } from "./checkMartialForms";
import { checkMeeting } from "./checkMeeting";
import { checkParkourCourse } from "./checkParkourCourse";
import { checkPartnerContacts } from "./checkPartnerContacts";
import { checkPropGrips } from "./checkPropGrips";
import { checkReadOrder } from "./checkReadOrder";
import { checkSceneTakes } from "./checkSceneTakes";
import { checkSledEffort } from "./checkSledEffort";
import { checkSportImpacts } from "./checkSportImpacts";
import { checkStoredTurns } from "./checkStoredTurns";
import { checkTextileScenes } from "./checkTextileScenes";
import { checkTourists } from "./checkTourists";
import { checkTrouserSquat } from "./checkTrouserSquat";
import { checkTugOfWar } from "./checkTugOfWar";
import { checkVehicleScenes } from "./checkVehicleScenes";
import { checkVictoryLap } from "./checkVictoryLap";
import { checkWardrobeFootwear } from "./checkWardrobeFootwear";
import { checkWheelService } from "./checkWheelService";

/**
 * The named scene checks: which scenes play every take, what each check reads
 * of a played take, and the verdict on one take.
 *
 * `scenes` runs them, and the gallery bake judges with them each take it
 * already plays, so a take both play is judged once by the same code.
 */
export namespace sceneChecks {
  /**
   * The scenes whose every take must play: every scene with a composition.
   *
   * A take changes only a scene's seed, bodies and skill, and a page plans
   * any of them on demand, so a take no check plays is first played by a
   * visitor.
   */
  export const PLAYED: readonly string[] = SCENES.filter(
    (scene: IScene): boolean => scene.composition !== null,
  ).map((scene: IScene): string => scene.id);

  /**
   * One named check that throws on failure. It reads played takes in their own
   * jobs, so a take is planned once for its track and every check that reads
   * it, and it plays the variants no take publishes in a job of its own.
   */
  export interface ICheck {
    /** What it checks, for the report. */
    name: string;

    /** The played takes it reads. */
    readers: readonly (checkSceneTakes.IReader | checkSceneTakes.ITrackReader)[];

    /** Plays and checks what no published take plays, if anything. */
    probe: (() => void) | null;
  }

  /** Each named check; all run, so one failure does not hide another. */
  export const CHECKS: readonly ICheck[] = [
    { name: "Breakaway carton", readers: [checkBreakaway], probe: null },
    { name: "Meeting in a square", readers: [checkMeeting], probe: null },
    { name: "Column to square", readers: [checkColumnToSquare], probe: null },
    {
      name: "Office, Fall and Rise, Dinner, Sneaking In, Arm Wrestle, Fingers at Work, and Grappling Rehearsal",
      readers: checkEverydayScenes.READERS,
      probe: checkEverydayScenes.probe,
    },
    {
      name: "Farewell",
      readers: checkFarewellScene.READERS,
      probe: checkFarewellScene.probe,
    },
    { name: "Tourists", readers: checkTourists.READERS, probe: null },
    { name: "Martial forms", readers: [checkMartialForms], probe: null },
    { name: "Kickboxing round", readers: [checkKickboxingRound], probe: null },
    {
      name: "Driving a Screw",
      readers: checkDrivingScrew.READERS,
      probe: null,
    },
    {
      name: "Victory lap with a low five",
      readers: checkVictoryLap.READERS,
      probe: checkVictoryLap.probe,
    },
    {
      name: "Bare-hand landings on partners",
      readers: checkPartnerContacts.READERS,
      probe: null,
    },
    {
      name: "Low table scramble",
      readers: checkLowTableScramble.READERS,
      probe: null,
    },
    { name: "Ball yard, golf, baseball and hammer releases", readers: checkSportImpacts.READERS, probe: null },
    { name: "Wheel service", readers: [checkWheelService], probe: null },
    { name: "Planted sled pressure and trailing sled custody", readers: checkSledEffort, probe: null },
    { name: "Braced floor aids", readers: checkBracedAidWalk, probe: null },
    { name: "Animal lead and draft", readers: [checkAnimalDraft], probe: null },
    { name: "Chariot team and standing driver", readers: [checkChariotDrive], probe: null },
    { name: "Cloth and rope material tracks", readers: [checkTextileScenes], probe: null },
    { name: "Worn trousers in a squat", readers: [checkTrouserSquat], probe: null },
    { name: "Rehearsed tug of war", readers: [checkTugOfWar], probe: null },
    { name: "Parkour course clearance", readers: checkParkourCourse.READERS, probe: null },
    { name: "Kitchen stir and spoon custody", readers: checkKitchenStir.READERS, probe: null },
    { name: "Grips held without slip", readers: checkPropGrips.READERS, probe: null },
    { name: "Digits on what they pick up", readers: checkDigitContacts.READERS, probe: null },
    { name: "Physical bounds of human motion", readers: checkHumanMotion.READERS, probe: null },
    { name: "Entity motion without a jump", readers: checkEntityMotion.READERS, probe: null },
    { name: "Joints below half a turn between stored frames", readers: checkStoredTurns.READERS, probe: null },
    { name: "Wardrobe footwear worn on the foot", readers: checkWardrobeFootwear.READERS, probe: null },
    { name: "Balance responses and bus braking", readers: [checkBalanceScene], probe: null },
    {
      name: "vehicles",
      readers: checkVehicleScenes.READERS,
      probe: checkVehicleScenes.probe,
    },
  ];

  /**
   * The published takes that no check is registered to read. A visitor can play such a
   * take and nothing has judged it, so a unit test asks for none before anything plays.
   *
   * @param jobs The takes, every take of {@link PLAYED} by default.
   * @param checks The registry.
   * @returns The unread takes.
   */
  export function unread(
    jobs: readonly checkSceneTakes.ITakeJob[] = checkSceneTakes.list(PLAYED),
    checks: readonly ICheck[] = CHECKS,
  ): checkSceneTakes.ITakeJob[] {
    return jobs.filter(({ id, index }: checkSceneTakes.ITakeJob): boolean =>
      !checks.some(({ readers }: ICheck): boolean =>
        readers.some(({ scene, takes }): boolean => scene === id && takes.includes(index))));
  }

  /** What the checks said of one take. */
  export interface IInspection {
    /** Every failure, one per line, or null when the take played as declared and every reading held. */
    failure: string | null;

    /**
     * The checks that judged the take's motion, by name. A played take that none
     * of them judged is a failure.
     *
     * @todo The compiler audits only people. Once its audit reads the contacts,
     *   custody and clearance of every subject of a take, it judges each take
     *   and names what it could not decide, and this list is no longer needed.
     */
    readings: string[];
  }

  /**
   * Judge one played take.
   *
   * @param compiler The session that played it, still open.
   * @param job The take.
   * @param result What playing it gave.
   * @returns The failure {@link inspect} finds, or null.
   */
  export function judge(
    compiler: AutoMovieCompiler,
    job: checkSceneTakes.ITakeJob,
    result: checkSceneTakes.IResult,
  ): string | null {
    return inspect(compiler, job, result).failure;
  }

  /**
   * Judge one played take: why it does not play as declared, and every check's
   * reading of what is drawn. Each reading runs even when another fails, so the
   * verdict names every check the take breaks. A human take must also read the same at each
   * second whatever was read before it.
   *
   * @param compiler The session that played it, still open.
   * @param job The take.
   * @param result What playing it gave.
   * @returns Every failure, and the checks that judged the take.
   */
  export function inspect(
    compiler: AutoMovieCompiler,
    job: checkSceneTakes.ITakeJob,
    result: checkSceneTakes.IResult,
  ): IInspection {
    const failures: string[] = result.success
      ? []
      : result.errors.map(({ job, reason }) => `${job.id} "${job.label}": ${reason}`);
    const readings: string[] = [];
    const { value } = result;
    if (value === null) return { failure: failures.join("\n"), readings };
    for (const { name, readers } of CHECKS)
      for (const reader of readers)
        if (reader.scene === job.id && reader.takes.includes(job.index))
          try {
            const { performance, ...played } = value;
            if ("readTrack" in reader) {
              if (reader.readTrack({ ...played, compiler }) !== 0) readings.push(name);
              continue;
            }
            if (performance === undefined)
              throw new Error("This contact check requires a human performance");
            if (reader.read({ ...played, performance, compiler }) !== 0) readings.push(name);
          } catch (error: unknown) {
            readings.push(name);
            failures.push(`${name}: ${reason(error)}`);
          }
    // Every human take is read in three orders, whether or not a named check
    // reads it. An entity study keeps no live reader past its track, so
    // `checkReadOrder.cases.test.ts` reads those studies from their own preparation.
    const { performance, ...played } = value;
    if (performance !== undefined)
      try {
        const order: string | null = checkReadOrder.read({ ...played, performance, compiler });
        if (order !== null) failures.push(`Read order: ${order}`);
      } catch (error: unknown) {
        failures.push(`Read order: ${reason(error)}`);
      }
    if (readings.length === 0)
      failures.push(`${job.id} "${job.label}": no check in sceneChecks.CHECKS judged anything of this take`);
    return { failure: failures.length === 0 ? null : failures.join("\n"), readings };
  }

  /**
   * A thrown value's message.
   *
   * @param error The thrown value.
   * @returns Its message, or the value as text.
   */
  export function reason(error: unknown): string {
    return TakeCompute.describeThrown(error, "checking the scene");
  }
}
