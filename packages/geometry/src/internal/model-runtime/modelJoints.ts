import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelJoint,
  IAutoMovieModelJointTravel,
  IAutoMovieModelPlace,
  IAutoMovieModelPlaceJoint,
  IAutoMovieModelPlaceSurface,
  IAutoMovieModelProducts,
  IAutoMovieRigCoupling,
  IAutoMovieRigRange,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJointTraits } from "../affordance-admission/IJointTraits";
import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import { jointTraits } from "../affordance-admission/jointTraits";
import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { compose } from "../rigid-transforms/transform";
import { axis } from "../rigid-transforms/transform/axis";
import { inverse, rotateVector } from "../rotation/quaternion";
import { cross, length, normalize, scale, subtract } from "../vectors/vector3";
import type { IJointMaking } from "./IJointMaking";
import type { ILineDrive } from "./ILineDrive";
import type { IMadeJoint } from "./IMadeJoint";
import type { IModelInput } from "./IModelInput";
import type { IModelPiece } from "./IModelPiece";
import type { IStopAxis } from "./IStopAxis";
import { LeftOut } from "./LeftOut";
import type { ModelIssues } from "./ModelIssues";
import { bendIndex } from "./bendIndex";
import { coupledStop } from "./coupledStop";
import { followedJoints } from "./followedJoints";
import { invertFrame } from "./invertFrame";
import { jointBeam } from "./jointBeam";
import { jointMoves } from "./jointMoves";
import { limitBend } from "./limitBend";
import { makeBends } from "./makeBends";
import { makeFormedSites } from "./makeFormedSites";
import { makeTravels } from "./makeTravels";
import { mirrorAxis } from "./mirrorAxis";
import { mirrorFrame } from "./mirrorFrame";
import { mirrorPlace } from "./mirrorPlace";
import { modelCouplings } from "./modelCouplings";
import { modelFormings } from "./modelFormings";
import { modelPartName } from "./modelPartName";
import type { placeModel } from "./placeModel";
import { rangeFromRest } from "./rangeFromRest";
import { slideToPlane } from "./slideToPlane";
import { statedSurface } from "./statedSurface";
import { turnToPlane } from "./turnToPlane";

/**
 * Resolve the joints, what each carries and how far it goes. A joint without a frame is
 * left out with those that ride it, and its parts stay fixed.
 */
export function modelJoints(
  input: IModelInput, layout: ReturnType<typeof placeModel>, pieces: readonly IModelPiece[], issues: ModelIssues,
): {
  joints: IAutoMovieModelProducts.IJoint[];
  affordances: IAutoMovieModelPlace[];
  frames: Map<string, IAutoMovieTransform>;
  owners: Map<string, string>;
  /** The joint that moves each joint or site which stands on no part that moves it. */
  riders: ReadonlyMap<string, string>;
  drives: Map<string, ILineDrive>;
  /** What the made joints follow. */
  ties: readonly IAutoMovieRigCoupling[];
  /** The couplings that the model states, in the forms of a rig. */
  couplings: readonly IAutoMovieRigCoupling[];
  /** How a pose sets each joint that follows others. */
  laws: IJointLaw[];
  /** The joints left out, each with its finding. */
  left: ReadonlyMap<string, LeftOut["cause"]>;
} {
  const left: Map<string, LeftOut["cause"]> = new Map();
  const owners: Map<string, string> = new Map();
  const inputs: Map<string, IAutoMovieModelJoint> = new Map();
  const frames: Map<string, IAutoMovieTransform> = new Map();
  const active: Set<string> = new Set();
  const joints: IAutoMovieModelProducts.IJoint[] = [];
  const affordances: IAutoMovieModelPlaceJoint[] = [];
  const resolved = layout.images.contacts.size
    ? new Map<string, IAutoMovieModelProducts.IJoint>()
    : undefined;
  const handles = layout.images.contacts.size
    ? new Map<string, IAutoMovieModelPlaceJoint>()
    : undefined;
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
  /** Coordinates that are no joint declared here. */
  const rigged: ReadonlySet<string> = new Set([
    ...[...(input.rig?.channels ?? []), ...(input.rig?.shares ?? [])].map((
      { id },
    ) => id),
    ...(input.formings?.length ? modelFormings(input.formings).channels.map((
      { id },
    ) => id) : []),
    ...[...layout.placed].flatMap(([name, { nested }]) => (nested?.joints ?? []).map((
      { id },
    ) => JSON.stringify([name, id]))),
  ]);
  const led: ReadonlyMap<string, IJointLaw | undefined> = followedJoints(input, rigged);
  /** The pieces that each joint carries, once every owner is known. */
  let carried: Map<string, string[]> | undefined;
  const riders: Map<string, string> = new Map();
  /** The joints that follow from bends, travels and formings, by their ids. */
  const made: Map<string, IMadeJoint> = new Map();
  const ties: IAutoMovieRigCoupling[] = [];
  const sited: ReadonlySet<string> = new Set(input.sites.map(({ id }) => id));
  const making: IJointMaking = {
    input,
    layout,
    issues,
    owners,
    riders,
    add,
    carrier: carrying,
  };
  const stopped = makeBends(making, pieces);
  makeTravels(making);
  makeFormedSites(making);
  for (const bend of stopped)
    limitBend(bend, making, made, (id) => {
      const joint = inputs.get(id);
      return joint ? parentOf(joint) : made.get(id)?.parent();
    });
  for (const id of [...made.keys(), ...inputs.keys()]) {
    try {
      visit(id);
    } catch (error) {
      // A joint that is left out has told why.
      if (!(error instanceof LeftOut)) throw error;
    }
  }
  for (const [part, id] of owners) if (left.has(id)) owners.delete(part);
  const drives: Map<string, ILineDrive> = new Map();
  const { laws, couplings } = modelCouplings(
    layout,
    owners,
    joints,
    affordances,
    drives,
    left,
    rigged,
    issues,
  );
  return {
    joints,
    affordances,
    owners,
    riders,
    frames,
    drives,
    ties,
    couplings,
    laws,
    left,
  };

  function add(rows: readonly IMadeJoint[], path: IMadeJoint["path"]): boolean {
    const taken: string | undefined = rows.map(({ id }) => id).find((id) =>
      inputs.has(id) || made.has(id) || sited.has(id),
    );
    if (taken !== undefined) {
      issues.tell(
        "model.assembly",
        "duplicate",
        [...path, "id"],
        `Another joint or site has the name ${taken}.`,
        taken,
      );
      return false;
    }
    for (const row of rows) made.set(row.id, row);
    return true;
  }

  /** The joint that carries a place, which on a bent part is the hinge of the link there. */
  function carrying(at: IAutoMovieModelAnchor | undefined): string | null {
    const part: string | null = at ? modelPartName(at.part) : null;
    if (!at || part === null) return null;
    const placed = layout.placed.get(part);
    const hinge: string | null | undefined = placed?.bend?.owners[
      bendIndex(placed, at.part, layout.anchor(at).translation)
    ];
    // A bend whose names are taken has no hinges, and the part stays in one piece.
    return hinge && made.has(hinge) ? hinge : (owners.get(part) ?? null);
  }

  function piecesOf(id: string): string[] {
    if (!carried) {
      carried = new Map();
      for (const { element, part } of pieces) {
        const owner: string | undefined = owners.get(part.id) ??
          owners.get(element.id);
        if (owner === undefined) continue;
        const group: string[] | undefined = carried.get(owner);
        if (group) group.push(part.id);
        else carried.set(owner, [part.id]);
      }
    }
    return carried.get(id) ?? [];
  }

  /** Place a joint that follows from a declaration, and tie it to what it follows. */
  function hang(
    { id, kind, parent: rides, frame, direction, range, follows }: IMadeJoint,
  ): IAutoMovieTransform {
    const parent: string | null = rides();
    const mount: IAutoMovieTransform | undefined = parent === null
      ? undefined
      : visit(parent);
    const parts: string[] = piecesOf(id);
    joints.push({
      id,
      kind,
      parent,
      rest: mount ? compose(invertFrame(mount), frame) : frame,
      parts,
      axes: [
        {
          channel: "travel",
          direction,
          unit: kind === "hinge" ? "deg" : "m",
          range,
        },
      ],
    });
    if (kind === "hinge" && range)
      affordances.push({
        id,
        kind,
        frame,
        parts,
        extent: null,
        travel: range[1],
        reverse: 0 - range[0],
        ...(parent !== null && { rides: parent }),
      });
    if (follows)
      ties.push({
        type: "table",
        id: `${id}#follows`,
        leader: follows.by,
        follower: { of: id },
        rows: follows.rows,
        ...(follows.repeats && { repeats: true }),
      });
    frames.set(id, frame);
    return frame;
  }

  /** The declared joint beneath another, before every joint has been visited. */
  function carrier(id: string): string | null | undefined {
    const joint = inputs.get(id);
    return joint?.rides !== undefined
      ? joint.rides
      : joint && owners.get(modelPartName(joint.at.part) ?? "");
  }

  function parentOf(joint: IAutoMovieModelJoint): string | null {
    return joint.rides === undefined
      ? riders.get(joint.id) ?? carrying(joint.at)
      : joint.rides;
  }

  function visit(id: string): IAutoMovieTransform {
    const done = frames.get(id);
    if (done) return done;
    if (left.has(id)) throw new LeftOut("joint", id, left.get(id));
    const joint = inputs.get(id);
    const own = made.get(id);
    if ((!joint && !own) || active.has(id))
      throw new RangeError(`Missing or cyclic joint ${id}`);
    active.add(id);
    try {
      const frame = own ? hang(own) : resolve(id, joint!);
      resolved?.set(id, joints[joints.length - 1]!);
      if (handles && affordances.at(-1)?.id === id)
        handles.set(id, affordances.at(-1)!);
      return frame;
    } catch (error) {
      const from: number = issues.errors.length;
      issues.collect(
        error,
        "model.assembly",
        own ? own.path : layout.path(joint!),
      );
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
    const image = layout.images.contacts.get(id);
    if (image) {
      const { of, mirror } = image;
      const original = visit(of);
      const source = resolved!.get(of)!;
      const parent = source.parent === null
        ? null
        : (mirror.contacts.get(source.parent) ?? source.parent);
      const mount = parent === null ? undefined : visit(parent);
      const across = mirrorAxis(original, mirror.normal);
      const frame = mirrorFrame(original, mirror, across);
      const parts = piecesOf(id);
      const axes = source.axes.map((one) => {
        const v = { ...one.direction, [across]: 0 - one.direction[across] };
        const direction = one.unit === "deg"
          ? { x: 0 - v.x, y: 0 - v.y, z: 0 - v.z }
          : v;
        return { ...one, direction };
      });
      const place = handles!.get(of);
      if (place)
        affordances.push({ ...mirrorPlace(place, id, image), parts, axis: axes[0]!.direction });
      joints.push({
        ...source,
        id,
        parts,
        parent,
        axes,
        rest: mount ? compose(invertFrame(mount), frame) : frame,
      });
      frames.set(id, frame);
      return frame;
    }
    const path: readonly (string | number)[] = layout.path(joint);
    const base = modelPartName(joint.at.part);
    if (base !== null && layout.placed.get(base)?.element.shape.type === "skin")
      throw new RangeError(`Skin ${base} cannot anchor joint ${id}`);
    const part: string | null = modelPartName(joint.at.part);
    const frame: IAutoMovieTransform = layout.anchor(joint.at);
    const parent: string | null = parentOf(joint);
    if (parent === id)
      throw new RangeError(`Joint ${id} is placed on ${part}, which it carries, so it must state what it rides`);
    const mount: IAutoMovieTransform | undefined = parent === null
      ? undefined
      : visit(parent);
    const rest: IAutoMovieTransform = mount
      ? compose(invertFrame(mount), frame)
      : frame;
    const parts: string[] = piecesOf(id);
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
      if (joint.flexion && "from" in joint.flexion) {
        const { from, ...limit } = joint.flexion;
        // A bend that cannot be read leaves the joint free about this axis.
        const range = issues.attempt("model.assembly", [...path, "flexion"], (): IAutoMovieRigRange => {
          if (
            from === "above" && (!parent || inputs.get(parent)?.kind !== "ball")
          )
            throw new RangeError(`The bend of joint ${id} from the bone above needs a ball joint there`);
          try {
            return rangeFromRest(
              limit, joint.lateral, axis(frame, "y"), from === "above" ? axis(mount!, "y") : from,
            );
          } catch (error) {
            throw new RangeError(`Flexion of joint ${id}: ${(error as Error).message}`);
          }
        });
        ball("flexion", cross(y, side), range);
      } else ball("flexion", cross(y, side), joint.flexion);
      ball("abduction", side, joint.abduction);
      ball("twist", y, joint.twist);
    } else {
      const {
        at, carries, rides, travel: stop, reverse: back, beam, rollingRadius, surface, ...spec
      }: IAutoMovieModelJointTravel = joint;
      const { turns, way: direction }: IJointTraits = jointTraits(joint);
      const linear: boolean = !turns;
      if (joint.axis && !length(joint.axis))
        issues.tell("model.assembly", "range", [...path, "axis"],
          `The axis of joint ${id} has no length, so it moves as one that states none`, id);
      const travel: number | undefined = reach("travel", stop, 1);
      const declared: number | undefined = reach("reverse", back, -1);
      const { minimum, maximum } = affordanceTravelRange({
        endless: joint.endless,
        travel,
        reverse: declared,
      });
      if (rollingRadius !== undefined) {
        if (linear)
          issues.tell("model.assembly", "unsupported", [...path, "rollingRadius"],
            `Joint ${id} slides, so it cannot roll.`, rollingRadius);
        if (rollingRadius <= 0)
          issues.tell("model.assembly", "range", [...path, "rollingRadius"],
            `The rolling radius of joint ${id} must be positive.`, rollingRadius);
      }
      const rolls: boolean = turns &&
        rollingRadius !== undefined &&
        rollingRadius > 0;
      // What rolls on goes round without end, so a whole turn is no stop.
      const range: [number, number] | null = (rolls && travel === 360) ||
        (travel === undefined && (joint.endless || led.has(id)))
        ? null
        : [minimum ?? 0, maximum ?? 0];
      axes.push({
        channel: "travel",
        direction,
        unit: linear ? "m" : "deg",
        range,
      });
      const branch = beam &&
        issues.attempt("model.assembly", [...path, "beam"], () => jointBeam(layout.placed, joint, frame, beam));
      const touches: IAutoMovieModelPlaceSurface | undefined = surface &&
        issues.attempt("model.assembly", [...path, "surface"], () => statedSurface(surface, at, frame, layout));
      affordances.push({
        ...spec,
        ...(touches ? { surface: touches } : {}),
        ...(rolls ? { rollingRadius } : {}),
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
        const riders: string[] | undefined = led.size ? [] : undefined;
        if (!jointMoves(id, stop.point.part, owners, carrier, riders))
          throw new RangeError(`Joint ${id} must move the point that meets its stop`);
        const point: IAutoMovieVector3 = layout.anchor(stop.point).translation;
        const plane: IAutoMovieTransform = layout.anchor(stop.plane);
        if (riders?.length) {
          const chain: IStopAxis[] = [];
          for (const name of riders) {
            const rider = inputs.get(name);
            if (!led.get(name) || !rider || rider.kind === "ball") continue;
            const pivot: IAutoMovieTransform = frames.get(name) ?? layout.anchor(rider.at);
            const traits: IJointTraits = jointTraits(rider);
            chain.push({
              id: name, origin: pivot.translation, turns: traits.turns,
              direction: rotateVector(pivot.rotation, traits.way), home: 0,
            });
          }
          if (chain.length) {
            chain.push({
              id, origin: frame.translation, turns,
              direction: rotateVector(frame.rotation, direction), home: 0,
            });
            const hit: number | null = coupledStop(point, plane, chain, led, way, turns ? 360 : Infinity);
            if (hit === null) throw new RangeError(`The point driven by ${id} misses the plane`);
            return hit;
          }
        }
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
      angle?: IAutoMovieRigRange,
    ): void {
      // The model is drawn at rest, so its range takes the rest in.
      if (angle && (angle.least > 0 ||
        angle.most < 0)) issues.tell("model.assembly", "range", [...path, channel],
        `Joint ${id} rests outside its ${channel} range of ${angle.least} to ${angle.most}`);
      axes.push({
        channel,
        direction,
        unit: "deg",
        range: angle
          ? [Math.min(angle.least, 0), Math.max(angle.most, 0)]
          : null,
      });
    }
  }
}
