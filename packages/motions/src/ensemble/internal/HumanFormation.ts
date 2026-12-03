import {
  AutoMovieEngineMath,
  AutoMovieEnginePopulationFormation,
} from "@automovie/engine";
import type {
  IAutoMovieFormationLayout,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFormation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFormationPath } from "./HumanFormationPath";
import { prepareFormationTrajectoryFrame } from "./prepareFormationTrajectoryFrame";

/*
 * Formations: validating one, and reading where each member's slot stands at a
 * film second, the way it travels between two seconds, and which member takes
 * which slot.
 *
 * A slot is laid by the engine's `formationSlotPosition` in its block's own
 * frame (the layout's geometry and dressing have that one owner), its depth
 * turned to run from the front rank to the rear, then turned by the block's
 * facing, moved by its offset and placed in the formation's frame at that
 * second. A member keeps its slot by its own travel: a cadenced march walks the
 * slot's way (`path`) and lets its step give, a free walk follows the slot by
 * speed matching (`walkStation`).
 */
export namespace HumanFormation {
  /*
   * A formation checked: every block's count within its layout's capacity, every
   * size positive.
   * Parameter formation: The formation.
   * Returns: The same formation.
   * A `parameter` refusal naming the block and the value
   * at fault.
   */
  export function create(
    formation: IAutoMovieMotionHumanFormation,
  ): IAutoMovieMotionHumanFormation {
    if (formation.blocks.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "blocks",
        value: 0,
        reason: "a formation has no block",
        fix: "give the formation at least one block",
      });
    formation.blocks.forEach(
      (block: IAutoMovieMotionHumanFormation.IBlock, b: number): void => {
        const capacity: number = HumanFormation.capacity(block.layout);
        if (block.count <= 0 || block.count > capacity)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `blocks[${b}].count`,
            value: block.count,
            feasible: {
              kind: "range",
              minimum: 1,
              maximum: capacity === Infinity ? null : capacity,
              unit: "",
            },
            reason: `block ${b} holds ${block.count} members, which its ${block.layout.kind} layout cannot place`,
            fix: "give the block a whole number of members its layout holds",
          });
      },
    );

    // A path frame that cannot be laid is refused here, as the formation is checked.
    if (formation.frame.kind === "path") HumanFormation.prepare(formation);
    return formation;
  }

  /*
   * A path frame's acceleration and braking when it states none, metres per
   * second squared: a pedestrian's normal desired speed over the relaxation
   * time of the social force model, 1.34 m/s over 0.5 s (Helbing and Molnar
   * 1995, Phys Rev E 51:4282), the initial rate of its driving term from rest.
   */
  export const ACCELERATION: number = 1.34 / 0.5;

  /*
   * Metres of path over which a path frame turns at a corner when it states
   * none (provisional: about two marching steps).
   */
  export const TURN: number = 1.5;

  /*
   * Seconds between two samples of a slot's way when the caller asks no other
   * (provisional: a few samples a step, as `walkFollowed.STEP`).
   */
  export const SAMPLE: number = 0.25;

  /*
   * How many members a layout places: its ranks times files, the square of a
   * wedge's depth, and any number for an arc or a scatter.
   * Parameter layout: The layout.
   * Returns: The capacity.
   */
  export function capacity(layout: IAutoMovieFormationLayout): number {
    if (layout.kind === "line" || layout.kind === "column")
      return layout.ranks * layout.files;
    if (layout.kind === "wedge") return layout.depth * layout.depth;
    return Infinity;
  }

  /*
   * How many members the formation holds.
   * Parameter formation: The formation.
   * Returns: The sum of its blocks' counts.
   */
  export function count(formation: IAutoMovieMotionHumanFormation): number {
    return formation.blocks.reduce(
      (sum: number, block: IAutoMovieMotionHumanFormation.IBlock): number =>
        sum + block.count,
      0,
    );
  }

  /*
   * A slot in the formation's own frame: its lateral and depth offsets from the
   * frame's origin, its facing relative to the frame, and its block, rank and
   * file.
   * Parameter formation: The formation.
   * Parameter index: The slot, from 0 in member order.
   * Returns: The slot's local place.
   * When the slot lies outside the formation.
   */
  export function local(
    formation: IAutoMovieMotionHumanFormation,
    index: number,
  ): IAutoMovieMotionHumanFormation.ILocal {
    let b: number = 0;
    let within: number = index;
    while (
      b < formation.blocks.length &&
      within >= formation.blocks[b]!.count
    ) {
      within -= formation.blocks[b]!.count;
      ++b;
    }
    if (index < 0 || b === formation.blocks.length)
      throw new RangeError(
        `Slot ${index} lies outside a formation of ${count(formation)}`,
      );
    const block: IAutoMovieMotionHumanFormation.IBlock = formation.blocks[b]!;

    // The block's own point: the engine's x is lateral, and its z, which grows rank by rank, is read as the depth toward the rear, so rank 0 is the front.
    const point: IAutoMovieVector3 =
      AutoMovieEnginePopulationFormation.formationSlotPosition(
        {
          id: `block${b}`,
          count: block.count,
          layout: block.layout,
          anchor: { x: 0, y: 0, z: 0 },
          facingDeg: 0,
          seed: block.seed ?? 0,
        },
        within,
      );
    const facing: number = block.facing ?? 0;
    const radians: number = (facing * Math.PI) / 180;
    const cosine: number = Math.cos(radians);
    const sine: number = Math.sin(radians);
    const layout: IAutoMovieFormationLayout = block.layout;
    const rank: number =
      layout.kind === "line"
        ? Math.floor(within / layout.files)
        : layout.kind === "column"
          ? within % layout.ranks
          : layout.kind === "wedge"
            ? Math.floor(Math.sqrt(within))
            : 0;
    const file: number =
      layout.kind === "line"
        ? within % layout.files
        : layout.kind === "column"
          ? Math.floor(within / layout.ranks)
          : layout.kind === "wedge"
            ? within - rank * rank
            : within;

    // Turned by the block's facing about its origin (a facing of 90 turns the block's front to the frame's left, as a heading of 90 turns +Z to +X), then moved by its offset.
    return {
      lateral: (block.offset?.lateral ?? 0) + point.x * cosine + point.z * sine,
      depth: (block.offset?.depth ?? 0) - point.x * sine + point.z * cosine,
      facing,
      block: b,
      rank,
      file,
    };
  }

  /*
   * A block's rear rank: the greatest rank its slots stand in.
   * Parameter formation: The formation.
   * Parameter block: The block, from 0.
   * Returns: The rank, 0 for a block of one rank.
   */
  export function rear(
    formation: IAutoMovieMotionHumanFormation,
    block: number,
  ): number {
    let first: number = 0;
    for (let b: number = 0; b < block; ++b) first += formation.blocks[b]!.count;
    let last: number = 0;
    for (let k: number = 0; k < formation.blocks[block]!.count; ++k)
      last = Math.max(last, local(formation, first + k).rank);
    return last;
  }

  /*
   * A formation prepared for reading: its frame laid once, then its frame and
   * slots read at any film second in closed form.
   */
  export interface IPrepared {
    /*
     * The formation.
     */
    formation: IAutoMovieMotionHumanFormation;

    /*
     * The film second the formation's frame comes to rest: a path frame's stop,
     * a trajectory's last sample; null for a fixed frame, which never moves, and
     * for a guide frame, whose guide's rest only the performance knows.
     */
    end: number | null;

    /*
     * The formation's frame at a film second: its origin and heading.
     * Parameter t: Film seconds.
     * Parameter read: Reads the guide's placed root, for a guide frame.
     * Returns: The origin, world metres, and the heading, degrees.
     * When a guide frame is read without a reader.
     */
    frame(
      t: number,
      read?: IAutoMovieMotionHumanFormation.Reader,
    ): IAutoMovieMotionHumanFormation.IFrameResult;

    /*
     * One slot's reader: its local place laid once, then moved into the frame at
     * a film second.
     * Parameter index: The slot.
     * Returns: The slot at film seconds `t`; `read` reads the guide's placed
     * root, for a guide frame.
     * When the slot lies outside the formation.
     */
    slot(
      index: number,
    ): (
      t: number,
      read?: IAutoMovieMotionHumanFormation.Reader,
    ) => IAutoMovieMotionHumanFormation.ISlot;

    /*
     * A slot's way's reader, between two film seconds, sampled every `step`
     * seconds and at both ends: the samples a march's `via` or a timed
     * trajectory (`AutoMovieArchetypeTrajectory.timed`) takes.
     * Parameter index: The slot.
     * Returns: The samples in time order from the first film second `start` to
     * the last, `end`, after it; `step` is seconds between samples, `SAMPLE`
     * when absent; `read` reads the guide's placed root, for a guide frame.
     * When the slot lies outside the formation.
     */
    path(
      index: number,
    ): (
      start: number,
      end: number,
      step?: number,
      read?: IAutoMovieMotionHumanFormation.Reader,
    ) => IAutoMovieMotionHumanFormation.ISample[];

    /*
     * Which slot each member takes, read at a film second: in member order, or
     * the assignment of least total distance from where the members stand to the
     * slots (Kuhn's Hungarian method, the engine's `assignMinimumCost`).
     * Parameter members: Where each member stands, world metres.
     * Parameter rule: `order` keeps member order; `nearest` minimises the total
     * distance.
     * Returns: The slot of each member at film seconds `t`; `read` reads the
     * guide's placed root, for a guide frame.
     * When there are more members than slots.
     */
    assign(
      members: readonly IAutoMovieVector3[],
      rule: AssignRule,
    ): (
      t: number,
      read?: IAutoMovieMotionHumanFormation.Reader,
    ) => number[];
  }

  /*
   * How members take slots: in member order, or by least total distance.
   */
  export type AssignRule = "order" | "nearest";

  /*
   * Prepare a formation for reading: a path frame is laid once
   * (`HumanFormationPath.lay`, at the frame's acceleration and turn or
   * `ACCELERATION` and `TURN`), and the frame and slots are then read from it.
   * Parameter formation: The formation.
   * Returns: The prepared formation.
   * When a path frame cannot be laid.
   */
  export function prepare(
    formation: IAutoMovieMotionHumanFormation,
  ): IPrepared {
    const f: IAutoMovieMotionHumanFormation.IFrame = formation.frame;
    const laid: HumanFormationPath.ILaid | null =
      f.kind === "path"
        ? HumanFormationPath.lay(
            f,
            f.acceleration ?? ACCELERATION,
            f.turn ?? TURN,
          )
        : null;
    // The frame by its kind, chosen once: a fixed, path or trajectory frame
    // reads no guide; a guide frame reads the guide's placed root.
    const frame: IPrepared["frame"] =
      f.kind === "fixed"
        ? (): IAutoMovieMotionHumanFormation.IFrameResult => ({
            at: f.at,
            heading: f.heading,
          })
        : f.kind === "path"
          ? (t: number): IAutoMovieMotionHumanFormation.IFrameResult =>
              laid!.at(t)
          : f.kind === "trajectory"
            ? prepareFormationTrajectoryFrame(f)
            : (
                t: number,
                read?: IAutoMovieMotionHumanFormation.Reader,
              ): IAutoMovieMotionHumanFormation.IFrameResult => {
                if (read === undefined)
                  throw new AutoMovieMotionHumanRefusal({
                    kind: "participant",
                    axis: "frame",
                    value: f.subject,
                    reason: `the formation follows ${f.subject}, whose placed path is read only while the performance places its members`,
                    fix: "read the slot from a law's context, or give the formation a fixed or path frame",
                  });
                const root: IAutoMovieMotionHumanActionContext.IRoot = read(
                  f.subject,
                  t,
                );
                return {
                  at: { x: root.position.x, y: 0, z: root.position.z },
                  heading: root.yaw,
                };
              };
    const slot: IPrepared["slot"] = (index: number) => {
      const spot: IAutoMovieMotionHumanFormation.ILocal = local(
        formation,
        index,
      );
      return (
        t: number,
        read?: IAutoMovieMotionHumanFormation.Reader,
      ): IAutoMovieMotionHumanFormation.ISlot => {
        const origin: IAutoMovieMotionHumanFormation.IFrameResult = frame(
          t,
          read,
        );
        return {
          at: place(origin, spot),
          heading: origin.heading + spot.facing,
          block: spot.block,
          rank: spot.rank,
          file: spot.file,
        };
      };
    };
    const path: IPrepared["path"] = (index: number) => {
      // A slot outside the formation is refused after the way's own bounds, as
      // the way's reader states them first.
      let spot: IAutoMovieMotionHumanFormation.ILocal | undefined;
      let outside: unknown;
      try {
        spot = local(formation, index);
      } catch (error) {
        outside = error;
      }
      return (
        start: number,
        end: number,
        step: number = SAMPLE,
        read?: IAutoMovieMotionHumanFormation.Reader,
      ): IAutoMovieMotionHumanFormation.ISample[] => {
        if (end <= start || step <= 0)
          throw new RangeError(
            `A slot's way runs forward in positive steps: ${start} to ${end} by ${step}`,
          );
        if (spot === undefined) throw outside;
        const last: number = Math.ceil((end - start) / step - 1e-9);
        const samples: IAutoMovieMotionHumanFormation.ISample[] = [];
        for (let k: number = 0; k <= last; ++k) {
          const t: number = k === last ? end : start + k * step;
          const at: IAutoMovieVector3 = place(frame(t, read), spot);
          samples.push({ time: t, x: at.x, y: at.y, z: at.z });
        }
        return samples;
      };
    };
    const assign: IPrepared["assign"] = (
      members: readonly IAutoMovieVector3[],
      rule: AssignRule,
    ) => {
      const slots: number = count(formation);
      if (members.length > slots)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "members",
          value: members.length,
          feasible: { kind: "range", minimum: 0, maximum: slots, unit: "" },
          reason: `${members.length} members cannot take distinct slots of ${slots}`,
          fix: "give the formation a slot for every member",
        });
      if (rule === "order")
        return (): number[] =>
          members.map((_: IAutoMovieVector3, i: number): number => i);
      const readers: ReturnType<IPrepared["slot"]>[] = [];
      for (let s: number = 0; s < slots; ++s) readers.push(slot(s));
      return (
        t: number,
        read?: IAutoMovieMotionHumanFormation.Reader,
      ): number[] => {
        const points: IAutoMovieVector3[] = readers.map(
          (at: ReturnType<IPrepared["slot"]>): IAutoMovieVector3 =>
            at(t, read).at,
        );
        return AutoMovieEngineMath.assignMinimumCost(
          members.map((m: IAutoMovieVector3): number[] =>
            points.map((p: IAutoMovieVector3): number =>
              Math.hypot(p.x - m.x, p.z - m.z),
            ),
          ),
        );
      };
    };
    const end: number | null =
      f.kind === "path"
        ? laid!.end
        : f.kind === "trajectory"
          ? (f.samples[f.samples.length - 1]?.time ?? null)
          : null;
    return { formation, end, frame, slot, path, assign };
  }

  /*
   * A place in the formation's own frame moved into the world by a frame's
   * origin and heading: lateral to the frame's right, depth to its rear.
   * Parameter origin: The frame at a second.
   * Parameter place: The lateral and depth offsets, metres.
   * Returns: The floor point, world metres.
   */
  export function place(
    origin: IAutoMovieMotionHumanFormation.IPlaceOrigin,
    place: IAutoMovieMotionHumanFormation.IPlacePlace,
  ): IAutoMovieVector3 {
    // The frame's lateral axis is its right, `(-cos h, 0, sin h)`, and its
    // depth runs to the rear, `-(sin h, 0, cos h)`, which is the engine's
    // `formationSlotPosition` placing the block with its facing turned about,
    // so a population designed from the same block stands on the same slots.
    const radians: number = (origin.heading * Math.PI) / 180;
    const sine: number = Math.sin(radians);
    const cosine: number = Math.cos(radians);
    return {
      x: origin.at.x - place.lateral * cosine - place.depth * sine,
      y: origin.at.y,
      z: origin.at.z + place.lateral * sine - place.depth * cosine,
    };
  }
}
