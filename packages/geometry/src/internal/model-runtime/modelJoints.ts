import type {
  IAutoMovieAffordance,
  IAutoMovieAngleRange,
  IAutoMovieModelJoint,
  IAutoMovieModelJointTravel,
  IAutoMovieModelProducts,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import { compose } from "../rigid-transforms/transform";
import { inverse, rotateVector } from "../rotation/quaternion";
import { cross, length, normalize, scale, subtract } from "../vectors/vector3";
import type { ILineDrive } from "./ILineDrive";
import type { IModelInput } from "./IModelInput";
import type { IModelPiece } from "./IModelPiece";
import { LeftOut } from "./LeftOut";
import type { ModelIssues } from "./ModelIssues";
import { bendIndex } from "./bendIndex";
import { invertFrame } from "./invertFrame";
import { jointBeam } from "./jointBeam";
import { jointMoves } from "./jointMoves";
import { measuredFlexion } from "./measuredFlexion";
import { modelCouplings } from "./modelCouplings";
import { modelPartName } from "./modelPartName";
import type { placeModel } from "./placeModel";
import { slideToPlane } from "./slideToPlane";
import { turnToPlane } from "./turnToPlane";

/**
 * Resolve the joints, what each carries and how far it goes. A joint without a frame is
 * left out with those that ride it, and its parts stay fixed.
 */
export function modelJoints(
  input: IModelInput, layout: ReturnType<typeof placeModel>, pieces: readonly IModelPiece[], issues: ModelIssues,
): {
  joints: IAutoMovieModelProducts.IJoint[];
  affordances: IAutoMovieAffordance[];
  frames: Map<string, IAutoMovieTransform>;
  owners: Map<string, string>;
  drives: Map<string, ILineDrive>;
  /** The joints left out, each with its finding. */
  left: ReadonlyMap<string, LeftOut["cause"]>;
} {
  const left: Map<string, LeftOut["cause"]> = new Map();
  const owners: Map<string, string> = new Map();
  const inputs: Map<string, IAutoMovieModelJoint> = new Map();
  const frames: Map<string, IAutoMovieTransform> = new Map();
  const active: Set<string> = new Set();
  const joints: IAutoMovieModelProducts.IJoint[] = [];
  const affordances: IAutoMovieAffordance[] = [];
  const spins: Set<string> = new Set();
  const gear = input.runningGear;
  if (gear && gear.type !== "hull") {
    if (gear.type === "towed") {
      for (
        const id of
        [...gear.wheels, ...gear.steered.front, ...gear.steered.rear]
      )
        spins.add(id);
    } else {
      for (const wheel of gear.wheels) spins.add(wheel.spin);
      if (gear.type === "tracked") for (const belt of gear.belts)
        for (const shoe of belt.shoes) spins.add(shoe);
    }
  }
  for (const joint of input.joints) {
    // Placement has told a second joint of one name.
    if (inputs.has(joint.id)) continue;
    inputs.set(joint.id, joint);
    for (const [i, name] of joint.carries.entries())
      issues.attempt("model.assembly", [...layout.path(joint), "carries", i], () => {
        if (issues.blocked.has(name)) throw issues.lost(name);
        if (
          owners.has(name) || !layout.placed.has(name) || layout.placed.get(name)?.element.shape.type === "skin"
        )
          throw new RangeError(`Invalid joint ownership of ${name}`);
        owners.set(name, joint.id);
      });
  }
  /** Bent bars whose links hang on hinges of their own. */
  const hinged: Set<string> = new Set();
  if (input.bends?.length) {
    const reserved = new Set([
      ...inputs.keys(),
      ...input.sites.map((site) => site.id),
    ]);
    const piecesByBar = new Map<string, string[]>();
    for (const piece of pieces) {
      if (!layout.placed.get(piece.element.id)?.bend) continue;
      let ids = piecesByBar.get(piece.element.id);
      if (!ids) piecesByBar.set(piece.element.id, ids = []);
      ids.push(piece.part.id);
    }
    for (const bend of input.bends) {
      const { part } = bend;
      if (owners.has(part)) {
        issues.tell(
          "model.bend",
          "unsupported",
          layout.path(bend),
          `The fixed end of ${part} cannot ride another joint`,
          part,
        );
        continue;
      }
      const placed = layout.placed.get(part)!;
      const { forms, spec, pivot, height, step, travel } = placed.bend!;
      const taken = forms.slice(1).map((_, i) => spec.id + (i + 1)).find((id) =>
        reserved.has(id),
      );
      if (taken !== undefined) {
        issues.tell(
          "model.bend",
          "duplicate",
          [...layout.path(bend), "id"],
          `Duplicate bend hinge ${taken}`,
          taken,
        );
        continue;
      }
      hinged.add(part);
      const bar = compose(placed.frame, placed.forms[0]!.frame);
      const ids = piecesByBar.get(part)!;
      let parent: string | null = null;
      for (let i: number = forms.length - 1; i > 0; --i) {
        const id: string = spec.id + i;
        reserved.add(id);
        const frame = compose(bar, {
          ...pivot,
          translation: { x: 0, y: i * step - height / 2, z: 0 },
        });
        const rest = parent === null
          ? frame
          : compose(invertFrame(frames.get(parent)!), frame);
        const parts = [ids[i - 1]!];
        owners.set(parts[0]!, id);
        frames.set(id, frame);
        joints.push({
          id,
          kind: "hinge",
          parent,
          rest,
          parts,
          axes: [
            {
              channel: "travel",
              direction: { x: 0, y: 1, z: 0 },
              unit: "deg",
              range: [-travel, travel],
            },
          ],
        });
        affordances.push({
          id,
          kind: "hinge",
          frame,
          parts,
          extent: null,
          travel,
          reverse: travel,
          ...(parent !== null && { rides: parent }),
        });
        parent = id;
      }
    }
  }
  for (const id of inputs.keys()) {
    try {
      visit(id);
    } catch (error) {
      // A joint that is left out has told why.
      if (!(error instanceof LeftOut)) throw error;
    }
  }
  for (const [part, id] of owners) if (left.has(id)) owners.delete(part);
  const drives: Map<string, ILineDrive> = new Map();
  if (input.joints.some((j) => j.kind !== "ball" && j.follows))
    modelCouplings(layout, owners, joints, affordances, drives, left, issues);
  return { joints, affordances, owners, frames, drives, left };

  /** The declared joint beneath another, before every joint has been visited. */
  function carrier(id: string): string | null | undefined {
    const joint = inputs.get(id);
    return joint?.rides !== undefined
      ? joint.rides
      : joint && owners.get(modelPartName(joint.at.part) ?? "");
  }

  function visit(id: string): IAutoMovieTransform {
    const done = frames.get(id);
    if (done) return done;
    if (left.has(id)) throw new LeftOut("joint", id, left.get(id));
    const joint = inputs.get(id);
    if (!joint || active.has(id))
      throw new RangeError(`Missing or cyclic joint ${id}`);
    active.add(id);
    try {
      return resolve(id, joint);
    } catch (error) {
      const from: number = issues.errors.length;
      issues.collect(error, "model.assembly", layout.path(joint));
      const cause = issues.errors[from] ?? issues.errors.at(-1);
      left.set(id, cause);
      throw new LeftOut("joint", id, cause);
    } finally {
      active.delete(id);
    }
  }

  function resolve(
    id: string,
    joint: IAutoMovieModelJoint,
  ): IAutoMovieTransform {
    const path: readonly (string | number)[] = layout.path(joint);
    const base = modelPartName(joint.at.part);
    if (base !== null && layout.placed.get(base)?.element.shape.type === "skin")
      throw new RangeError(`Skin ${base} cannot anchor joint ${id}`);
    const part: string | null = modelPartName(joint.at.part);
    const frame: IAutoMovieTransform = layout.anchor(joint.at);
    const bar = part === null ? undefined : layout.placed.get(part);
    let parent: string | null = joint.rides !== undefined
      ? joint.rides
      : ((part && owners.get(part)) ?? null);
    if (
      joint.rides === undefined &&
      part !== null &&
      bar?.bend &&
      hinged.has(part)
    ) {
      const index = bendIndex(bar, joint.at.part, frame.translation);
      parent =
        index < bar.bend.forms.length - 1 ? bar.bend.spec.id + (index + 1) : null;
    }
    if (parent === id)
      throw new RangeError(`Joint ${id} is placed on ${part}, which it carries, so it must state what it rides`);
    const mount: IAutoMovieTransform | undefined = parent === null
      ? undefined
      : visit(parent);
    const rest: IAutoMovieTransform = mount
      ? compose(invertFrame(mount), frame)
      : frame;
    const parts: string[] = pieces.filter((piece: IModelPiece): boolean => owners.get(piece.element.id) === id)
      .map((piece: IModelPiece): string => piece.part.id);
    const axes: IAutoMovieModelProducts.IAxis[] = [];
    const y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    if (joint.kind === "ball") {
      const lateral: IAutoMovieVector3 = rotateVector(
        inverse(frame.rotation),
        joint.lateral,
      );
      const side: IAutoMovieVector3 = normalize(cross(lateral, y));
      if (!length(side))
        throw new RangeError(`Joint ${id} requires an independent lateral axis`);
      if (joint.flexion && "type" in joint.flexion) {
        const measured = joint.flexion;
        // A bend that cannot be read leaves the joint free about this axis.
        const range = issues.attempt("model.assembly", [...path, "flexion"], (): IAutoMovieAngleRange => {
          if ((measured.type === "included" || measured.parent !== undefined) &&
            (!parent || inputs.get(parent)?.kind !== "ball"))
            throw new RangeError(`Measured bend ${id} needs a parent ball joint`);
          try {
            return measuredFlexion(measured, joint.lateral, frame, mount);
          } catch (error) {
            throw new RangeError(`Flexion of joint ${id}: ${(error as Error).message}`);
          }
        });
        ball("flexion", cross(y, side), range);
      } else ball("flexion", cross(y, side), joint.flexion);
      ball("abduction", side, joint.abduction);
      ball("twist", y, joint.twist);
    } else {
      const { at, carries, rides, travel: stop, reverse: back, follows, beam, ...spec } = joint;
      const linear: boolean = ["button", "trigger", "slider", "pedal"].includes(
        joint.kind,
      );
      const direction: IAutoMovieVector3 = joint.kind === "slider"
        ? { x: 1, y: 0, z: 0 }
        : linear
          ? { x: 0, y: -1, z: 0 }
          : y;
      const travel: number | undefined = reach("travel", stop, 1);
      const declared: number | undefined = reach("reverse", back, -1);
      const { minimum, maximum } = affordanceTravelRange({
        kind: joint.kind,
        travel,
        reverse: declared,
      });
      const rolling: boolean = spins.has(id) && !linear && travel === 360;
      const range: [number, number] | null = rolling || (travel === undefined && (joint.kind === "crank" || !!follows))
        ? null
        : [minimum ?? 0, maximum ?? 0];
      axes.push({
        channel: "travel",
        direction,
        unit: linear ? "m" : "deg",
        range,
      });
      const branch = beam &&
        issues.attempt("model.assembly", [...path, "beam"], () => jointBeam(input, joint, beam));
      affordances.push({
        ...spec,
        frame,
        extent: null,
        parts,
        ...(parent ? { rides: parent } : {}),
        ...(travel === undefined ? {} : { travel }),
        ...(declared === undefined ? {} : { reverse: declared }),
        ...(branch ? { beam: branch } : {}),
      });

      /** A stated end, or none where it cannot be read. No joint goes a negative way. */
      function reach(
        field: string,
        stop: IAutoMovieModelJointTravel["travel"],
        way: 1 | -1,
      ): number | undefined {
        const value: number | undefined = issues.attempt(
          "model.assembly",
          [...path, field],
          () => end(stop, way),
        );
        if (value === undefined || value >= 0) return value;
        issues.tell(
          "model.assembly",
          "range",
          [...path, field],
          `Negative travel at ${id}`,
          value,
        );
        return 0;
      }

      /** How far the joint goes forward or back to a stated end. */
      function end(
        stop: IAutoMovieModelJointTravel["travel"],
        way: 1 | -1,
      ): number | undefined {
        if (typeof stop !== "object") return stop;
        if ("arc" in stop) {
          if (linear) throw new RangeError(`Joint ${id} slides and has no arc`);
          const turn: number = stop.arc / stop.radius * (180 / Math.PI);
          // Own arc over radius can overflow binary64.
          if (turn === Infinity)
            throw new RangeError(`Unrepresentable turn at ${id}`);
          return turn;
        }
        if (!jointMoves(id, stop.point.part, owners, carrier))
          throw new RangeError(`Joint ${id} must move the point that meets its stop`);
        const point: IAutoMovieVector3 = layout.anchor(stop.point).translation;
        const plane: IAutoMovieTransform = layout.anchor(stop.plane);
        const along: IAutoMovieVector3 = scale(
          rotateVector(frame.rotation, direction),
          way,
        );
        return linear
          ? slideToPlane(point, along, plane)
          : turnToPlane(
              frame.translation,
              along,
              subtract(point, frame.translation),
              plane,
            );
      }
    }
    joints.push({ id, parent, kind: joint.kind, rest, axes, parts });
    frames.set(id, frame);
    return frame;

    function ball(
      channel: string,
      direction: IAutoMovieVector3,
      angle?: IAutoMovieAngleRange,
    ): void {
      // The model is drawn at rest, so its range takes the rest in.
      if (angle && (angle.min > 0 ||
        angle.max < 0)) issues.tell("model.assembly", "range", [...path, channel],
        `Joint ${id} rests outside its ${channel} range of ${angle.min} to ${angle.max}`);
      axes.push({
        channel,
        direction,
        unit: "deg",
        range: angle ? [Math.min(angle.min, 0), Math.max(angle.max, 0)] : null,
      });
    }
  }
}
