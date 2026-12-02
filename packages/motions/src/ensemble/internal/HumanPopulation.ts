import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieFormationBlock,
  IAutoMovieFormationDesign,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanPopulation,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFormation } from "./HumanFormation";
import { humanFrameHeading } from "../../posture/internal/humanFrameHeading";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { prepareFindEnteredHumanSegment } from "../../perform/internal/findEnteredHumanSegment";

/*
 * Background members handed to the instanced population layer: their places as
 * one formation design, and their motion as a cycle of a performed template
 * member's own displayed poses, so a background soldier marches the march the
 * foreground marches.
 *
 * A population is a detail the author declares (`IHumanEnsemble.detail`), never
 * a camera's choice. A population uses steady motion because a population
 * member cannot be synced, cut or reached, so `cycle` refuses a template whose
 * window is not inside one stepping action. `standing` holds the pose of one
 * settled stand at every phase. The design lays the formation's blocks for the
 * engine's own `formationSlotPosition`, whose placement with the facing turned
 * about is the formation's (`HumanFormation`), so a population member stands on
 * the slot it would have had as a performer; the performed members are its hero
 * overrides.
 */
export namespace HumanPopulation {
  /*
   * An ensemble's formation as one formation design: its blocks as the design's
   * blocks (`IAutoMovieFormationBlock`), its frame at a film second as the
   * design's anchor and facing turned about (the engine lays a layout's depth
   * ahead, the formation behind), and every member that is performed as a hero
   * override, so the population layer draws the others.
   * Parameter ensemble: The ensemble, standing in a formation.
   * Parameter props: The design's id and model group, and the film second its frame
   * is read at.
   * Returns: The design.
   * When the ensemble has no formation or no population
   * member.
   */
  export function design(
    ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
    props: IAutoMovieMotionHumanPopulation.IDesignProps,
  ): IAutoMovieFormationDesign {
    const formation: IAutoMovieMotionHumanFormation | undefined =
      ensemble.input.formation;
    const population: number = ensemble.members.filter(
      (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
        m.detail === "population",
    ).length;
    if (formation === undefined || population === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `${ensemble.input.id}.detail`,
        value: population,
        reason:
          formation === undefined
            ? "a population is laid by the ensemble's formation, and it has none"
            : "the ensemble has no population member",
        fix: "give the ensemble a formation and declare its background members `population`",
      });
    const origin: IDesignOrigin = HumanFormation.prepare(formation).frame(
      props.time ?? 0,
    );
    return {
      id: props.id,
      model: props.model,
      count: HumanFormation.count(formation),
      layout: formation.blocks[0]!.layout,
      blocks: formation.blocks.map(
        (
          block: IAutoMovieMotionHumanFormation.IBlock,
        ): IAutoMovieFormationBlock => ({
          layout: block.layout,
          count: block.count,
          ...(block.offset === undefined ? {} : { offset: block.offset }),
          ...(block.facing === undefined ? {} : { facing: block.facing }),
          seed: block.seed ?? 0,
        }),
      ),
      anchor: origin.at,
      facingDeg: origin.heading + 180,
      seed: formation.blocks[0]!.seed ?? 0,
      capabilities: [],
      heroOverrides: ensemble.members
        .filter(
          (m: IAutoMovieMotionHumanEnsemble.IMember): boolean =>
            m.detail !== "population",
        )
        .map(
          (m: IAutoMovieMotionHumanEnsemble.IMember): IDesignResult => ({
            slot: m.index,
            actor: m.subject,
          }),
        ),
    };
  }
  /*
   * A template member's cycle: its displayed poses over one stride from the
   * first heel strike at or after `from`, at `samples` even phases.
   * Parameter performance: The performance the template is performed in.
   * Parameter template: The template's subject.
   * Parameter from: The film second the cycle is sought from.
   * Parameter samples: How many phases; positive.
   * Returns: The cycle.
   * When no stepping action of the template holds a
   * whole stride from `from`.
   */
  export function cycle(
    performance: HumanPopulation.IPerformance,
    template: string,
    from: number,
    samples: number,
  ): IAutoMovieMotionHumanPopulation.ICycle {
    const segment: HumanPopulation.ISegment | undefined = performance
      .segments(template)
      .find(
        (s: HumanPopulation.ISegment): boolean =>
          s.entryTime <= from && from < s.end,
      );
    const strikes: ICycleNextS[] = (segment?.motion.events ?? [])
      .filter((e: IAutoMovieMotionEvent): boolean =>
        /^(left|right)HeelStrike\d+$/.test(e.name),
      )
      .map(
        (e: IAutoMovieMotionEvent): ICycleNextS => ({
          time: segment!.offset + e.ratio * segment!.motion.end,
          side: e.name.startsWith("left") ? "left" : "right",
        }),
      )
      .filter(
        (s: ICycleStrikesB): boolean =>
          s.time >= from && s.time < segment!.end,
      )
      .sort((a: ICycleStrikesB, b: ICycleStrikesB): number => a.time - b.time);
    const start: ICycleNextS | undefined = strikes[0];
    const next: ICycleNextS | undefined = strikes.find(
      (s: ICycleNextS): boolean =>
        start !== undefined && s.side === start.side && s.time > start.time,
    );
    if (
      segment === undefined ||
      start === undefined ||
      next === undefined ||
      samples <= 0
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        performer: template,
        axis: "cycle",
        value: segment?.name ?? null,
        reason:
          segment === undefined
            ? `${template} performs nothing at ${from.toFixed(3)} s`
            : `${template}'s ${segment.name} holds no whole stride from ${from.toFixed(3)} s, so it is no steady cycle`,
        fix: "take the cycle from a template stepping steadily through a whole stride",
      });

    // The poses over the stride, moved to the origin facing +Z with the travel taken out.
    const period: number = next.time - start.time;
    const shown: (t: number) => IAutoMoviePose = performance.pose(template);
    const first: IAutoMoviePose = shown(start.time);
    const last: IAutoMoviePose = shown(next.time);
    const origin: IAutoMovieVector3 = first.root?.translation ?? {
      x: 0,
      y: 0,
      z: 0,
    };
    const end: IAutoMovieVector3 = last.root?.translation ?? origin;
    const stride: number = Math.hypot(end.x - origin.x, end.z - origin.z);
    const heading: number =
      stride > 1e-9 ? Math.atan2(end.x - origin.x, end.z - origin.z) : 0;
    const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
      { x: 0, y: 1, z: 0 },
    )((-heading * 180) / Math.PI);
    const travelled: ReturnType<typeof prepareTravelled> = prepareTravelled(
      origin,
      back,
      stride,
    );
    const poses: IAutoMoviePose[] = [];
    for (let i: number = 0; i < samples; ++i) {
      const ratio: number = i / samples;
      poses.push(travelled(ratio, shown(start.time + ratio * period)));
    }
    return {
      gait: segment.name,
      period: period,
      strideMeters: stride,
      poses,
    };
  }

  /*
   * Hold the displayed pose at the chosen stand's `settled` event. Every phase
   * uses that pose with zero stride, expressed at the slot origin facing +Z
   * with the root height measured above the stand's floor. The segment's placed
   * duration gives the period of the pose take. The take may use a settled
   * event at the end when the performance still displays that stand at the
   * event.
   * Parameter performance: The performance containing the template stand.
   * Parameter template: The template's subject id.
   * Parameter from: Film second used to select the template's active stand.
   * Parameter samples: Positive integral phase count below 2^32, matching other
   * takes baked with this one.
   * Returns: A held `stand` take.
   * When the selected action has no settled stand on
   * ground within its placed span or the sample count is invalid.
   */
  export function standing(
    performance: HumanPopulation.IPerformance,
    template: string,
    from: number,
    samples: number,
  ): IAutoMovieMotionHumanPopulation.ICycle {
    if (!Number.isInteger(samples) || samples <= 0 || samples >= 2 ** 32)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        performer: template,
        axis: "samples",
        value: samples,
        reason: "a standing take needs a positive whole phase count",
        fix: "give the same positive phase count as the other pose takes",
      });
    const segments: readonly HumanPopulation.ISegment[] =
      performance.segments(template);
    const terminal: HumanPopulation.ISegment | undefined = segments.at(-1);
    const entered = prepareFindEnteredHumanSegment(segments);
    const selected: HumanPopulation.ISegment | undefined = entered(from);
    const segment: HumanPopulation.ISegment | undefined =
      selected !== undefined && (from < selected.end || (selected === terminal && from === selected.end))
        ? selected
        : undefined;
    const settled: IAutoMovieMotionEvent | undefined =
      segment?.motion.events.find(
        (event: IAutoMovieMotionEvent): boolean => event.name === "settled",
      );
    const t: number | null =
      segment === undefined || settled === undefined
        ? null
        : segment.offset + settled.ratio * segment.motion.end;
    // A successor entering at the event takes over the display. The last
    // segment can still supply its exact ending pose.
    if (
      segment?.name !== "stand" ||
      t === null ||
      t < segment.entryTime ||
      t > segment.end ||
      entered(t) !== segment ||
      segment.motion.contacts.some(
        (contact: IAutoMovieMotionHumanContactWindow): boolean =>
          contact.support.kind !== "ground",
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        performer: template,
        axis: "standing",
        value: segment?.name ?? null,
        reason: `${template} has no settled stand on ground to hold at ${from.toFixed(3)} s`,
        fix: "select a stand whose settled pose is displayed on ground",
      });

    const pose: IAutoMoviePose = performance.pose(template)(t);
    const floor: number = HumanSupportFrame.floor(
      segment.context.body,
      segment.context.entry,
    );
    const held: IAutoMoviePose =
      pose.root === null
        ? pose
        : {
            ...pose,
            root: {
              ...pose.root,
              translation: { x: 0, y: pose.root.translation.y - floor, z: 0 },
              rotation: AutoMovieEngineQuaternion.multiply(
                humanFrameTurn(-humanFrameHeading(pose.root.rotation)),
                pose.root.rotation,
              ),
            },
          };
    return {
      gait: "stand",
      period: segment.end - segment.entryTime,
      strideMeters: 0,
      poses: new Array<IAutoMoviePose>(samples).fill(held),
    };
  }

  /*
   * What a take reads of the performance: its segments and displayed poses.
   */
  export interface IPerformance {
    /*
     * The template's placed actions, in placement order.
     */
    segments(subject: string): readonly ISegment[];

    /*
     * Prepare the subject's displayed pose, read by a film second.
     */
    pose(subject: string): (t: number) => IAutoMoviePose;
  }

  /*
   * What a take reads of a placed action: its name and placement, its plan's
   * events, length and contacts, and its body and entry state.
   */
  export type ISegment = Pick<
    IAutoMovieMotionHumanSegment,
    "index" | "name" | "offset" | "entryTime" | "end"
  > & {
    motion: Pick<
      IAutoMovieMotionHumanSegment["motion"],
      "events" | "end" | "contacts"
    >;
    context: Pick<IAutoMovieMotionHumanSegment["context"], "body" | "entry">;
  };
}

/*
 * Prepare to move a pose of a stride to the origin facing +Z with the travel
 * taken out.
 * Parameter origin: The stride's first root, world metres.
 * Parameter back: The turn that takes the stride's heading to +Z.
 * Parameter stride: The stride's travel, metres.
 * Returns: The pose moved, by its share of the stride and the pose.
 */
function prepareTravelled(
  origin: IAutoMovieVector3,
  back: IAutoMovieQuaternion,
  stride: number,
): (ratio: number, pose: IAutoMoviePose) => IAutoMoviePose {
  return (ratio: number, pose: IAutoMoviePose): IAutoMoviePose => {
    if (pose.root === null) return pose;
    const moved: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      back,
      {
        x: pose.root.translation.x - origin.x,
        y: pose.root.translation.y,
        z: pose.root.translation.z - origin.z,
      },
    );
    return {
      ...pose,
      root: {
        ...pose.root,
        translation: { x: moved.x, y: moved.y, z: moved.z - ratio * stride },
        rotation: AutoMovieEngineQuaternion.multiply(back, pose.root.rotation),
      },
    };
  };
}

/*
 * The record of `ICycleNextS`'s site.
 */
type ICycleNextS = { time: number; side: string };



/*
 * The record of `ICycleStrikesB`'s site.
 */
type ICycleStrikesB = { time: number };





/*
 * The record of `IDesignResult`'s site.
 */
type IDesignResult = { slot: number; actor: string };

/*
 * The record of `IDesignOrigin`'s site.
 */
type IDesignOrigin = { at: IAutoMovieVector3; heading: number };
