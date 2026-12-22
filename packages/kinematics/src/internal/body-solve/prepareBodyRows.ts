import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanAnkleDorsiflexion } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { BODY_LIMBS } from "./BODY_LIMBS";
import type { BodyChoices } from "./BodyChoices";
import { BodyRow } from "./BodyRow";
import type { IBodyCarrier } from "./IBodyCarrier";
import type { IBodyCentre } from "./IBodyCentre";
import type { IBodyClearance } from "./IBodyClearance";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyDrift } from "./IBodyDrift";
import type { IBodySource } from "./IBodySource";
import { placeBodyHold } from "./placeBodyHold";
import type { prepareBody } from "./prepareBody";
import { prepareBodyCapture } from "./prepareBodyCapture";
import { prepareFlightTurn } from "./prepareFlightTurn";
import { RANGE_INSET } from "./RANGE_INSET";
import { tippingShift } from "./tippingShift";
import { turnRateRows } from "./turnRateRows";
import { turnVector } from "./turnVector";

const AXES: readonly Vector[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
const COMPONENTS = ["x", "y", "z"] as const;
const LEVEL = ["x", "z"] as const;
const NOTHING: IBodySource.IRows = { kinds: new Uint8Array(0), values: new Float64Array(0), slopes: new Float64Array(0) };
/**
 * The rows of a planned place of the mass centre, a thousand times as strong as a
 * place that a motion only prefers. One of those five centimetres away moves the
 * centre by less than a tenth of a millimetre, which the next plan takes back.
 */
const AIM: number = Math.sqrt(1000) * BodyRow.metre;
/** A vector is within its limit when each component is within this share of it. */
const COMPONENT: number = Math.sqrt(1 / 3);

/**
 * Prepare the rows of one instant of one actor: the ranges of every joint, the
 * places and attitudes that are held, and the mass centre over what bears it.
 *
 * Ranges, holds, balance and the parts that must stay apart are sources of their
 * own, so a balance that cannot be kept leaves the limbs where they belong. A
 * body that bears another one balances the mass centre of both.
 *
 * What the reference already exceeds without a goal behind it, an authored joint
 * or a lean in motion, may stay but not grow. A body on both feet may not even
 * lean into a step.
 *
 * A level force moves the point over which the body balances. The mass centre
 * leans against it by as much, so the feet bear the body where the reference has
 * them bear it. That lean is only sought, while the balance itself is a limit.
 *
 * @param props.actor Whose change the rows read.
 * @param props.pose The pose of the actor, which the rows show.
 * @param props.carriers What carries each hold, null for the world.
 * @param props.choices What the solve chose last for what the holds leave free.
 * @param props.drift The reference near the instant, null where it is not known.
 * @param props.first Whether the motion begins at the instant.
 * @param props.loads The bodies that this one bears, with the kilograms that rest
 *   on it, the mass centre of each in the stated pose and its reference near the
 *   instant.
 */
export function prepareBodyRows(props: {
  readonly actor: number;
  readonly tools: Pick<ReturnType<typeof prepareBody>, "body" | "clearance" | "masses" | "mass" | "place">;
  readonly pose: Solve.IArticulatedPose;
  readonly demand: IBodyDemand;
  readonly carriers: readonly (IBodyCarrier | null)[];
  readonly choices: BodyChoices;
  readonly drift: IBodyDrift | null;
  readonly first: boolean;
  readonly loads: readonly (IBodyClearance.IActor & Pick<prepareBodyCapture.IBody, "body"> & {
    readonly mass: number; readonly centre: Vector; readonly drift: IBodyDrift | null })[];
}) {
  const { actor, tools, tools: { body, clearance }, pose, demand, carriers, choices, drift, first, loads } = props;
  // A part whose place is given meets the ground where that place says.
  const placed: ReadonlySet<string> = new Set(demand.holds.flatMap(({ bone, exact, target }) => exact && target ? [bone] : []));
  const apart: readonly IBodyClearance[] = [clearance.self(actor, pose),
    ...demand.ground ? [clearance.ground(actor, pose, demand.ground, placed)] : []];
  const { count, ranges } = body;
  const change: IBodySource.IColumn = { type: "change", actor };
  // Only what these holds leave free. The other freedoms of the performance are not read here.
  const free: readonly string[] = [...new Set(demand.holds.flatMap(({ attitude, terms }, i) =>
    [...attitude ? terms.free : [], ...carriers[i]?.grip ?? []].map(({ id }) => id)))];
  pose.refer(demand.stated.root, demand.stated.joints);
  const { equal, atMost, preferred } = Solve.ConstrainedRow;
  const { metre, degree } = BodyRow;
  // What the reference takes of each range, and what the solve may take.
  const taken: Float64Array = new Float64Array(ranges.length);
  pose.range(degree, taken, 0);
  // The ankle of a foot that bears nothing bends up less than a loaded one.
  const lowered: Float64Array = new Float64Array(ranges.length);
  for (const [i, { bone, axis, side }] of ranges.entries())
    if (axis === "flexion" && side === "most" && demand.unloaded.has(bone)) {
      const bent: number = demand.stated.joints.find((joint) => joint.bone === bone)?.flexion ?? 0;
      lowered[i] = Math.max(0, degree * (bent - AutoMovieHumanAnkleDorsiflexion.unloaded) - taken[i]!);
      taken[i]! += lowered[i]!;
    }
  const inside: Float64Array = new Float64Array(ranges.length).fill(RANGE_INSET * degree);
  for (const [i, { side }] of ranges.entries()) if (side === "least")
    // A narrow range keeps at least half of its width.
    inside.fill(Math.min(inside[i]!, Math.max(0, -taken[i]! - taken[i + 1]!) / 4), i, i + 2);
  for (const [i, { bone }] of ranges.entries()) if (demand.judged.has(bone) || lowered[i]) taken[i] = -Infinity;
  const held: Float64Array = taken.map((value, i) => Math.max(value, -inside[i]!));
  const borne: number = loads.reduce((sum, { mass }) => sum + mass, tools.mass);
  /** The mass centre of this body with those that it bears. */
  const weigh = (others: readonly Vector[]): Vector =>
    others.reduce((sum, centre, i) => V.addScaled(sum, centre, loads[i]!.mass / borne), V.scale(pose.centre(), tools.mass / borne));
  const entered: Vector = weigh(loads.map(({ centre }) => centre));
  const flight = demand.airborne ? prepareFlightTurn(tools, pose) : null;
  pose.refer(demand.root, demand.joints);
  const area = demand.support && entered.y > demand.support.height ? demand.support : null;
  const acting = demand.forces.filter((force) => force.acting);
  const tipped: Vector = tippingShift(acting, area?.floor ?? 0, borne);
  // A mass centre that the forces move is over the feet where it would be over feet moved the other way.
  const under = (edges: readonly IBodyDemand.IEdge[]): IBodyDemand.IEdge[] =>
    edges.map(({ normal, offset }) => ({ normal, offset: offset - dot(normal, tipped) }));
  const bearing = area && { ...area, edges: under(area.edges) };
  // Without the rate of a load the common centre is judged where it is.
  const weights = [{ actor, body, pose, drift, mass: tools.mass }, ...loads].flatMap(({ drift: beside, mass, ...rest }) =>
    beside ? [{ actor: rest.actor, body: rest.body, pose: rest.pose, drift: beside, share: mass / borne }] : []);
  const capture = bearing?.standing && weights.length > loads.length ?
    prepareBodyCapture(weights, { ...bearing, edges: under(bearing.reach(entered.y - bearing.height)) }) : null;
  /** The place that a plan gave the common mass centre, null without one. */
  let aimed: Vector | null = null;
  // Its mass centre follows the capture point and thus stays over the feet once it is there. Nothing brings it there at first.
  const support = capture && !first ? [] : bearing?.edges ?? [];
  // A law leads its own body and knows no weight or force that comes on top, so on both feet none of that lean may stay.
  const steady: boolean = !!bearing?.standing && loads.length + acting.length > 0;
  const leans: number[] = support.map(({ normal }, i) => steady ? 0 : Math.max(0, dot(normal, entered) - area!.edges[i]!.offset));
  const sought: Vector | null = area && !flight && demand.forces.length ? V.subtract(pose.centre(), tippingShift(
    demand.forces.map(({ newtons, point, share }) => ({ newtons: V.scale(newtons, share), point })), area.floor, borne)) : null;
  const spans = demand.holds.flatMap(({ limb, bone, terms: { span } }) => limb && span !== null
    ? [{ bone, root: BODY_LIMBS[limb][0], span }] : []);
  // The points of a goal that must meet something, which its frame carries.
  const touches = demand.holds.flatMap(({ bone, exact, goal, terms }, hold) => exact && goal ? goal.contacts.flatMap(({ requested, boundMetres }) => {
    if (boundMetres === null) return [];
    const local: Vector = Rigid.prepareLocalPoint(goal.requested)(requested);
    return [{ bone, local, hold, target: terms.free.length || carriers[hold] ? null : requested, bound: boundMetres }];
  }) : []);
  /** Where each hold belongs at the choices taken last, and how they move it. */
  const places = () => demand.holds.map((hold, i) => placeBodyHold(hold, carriers[i]!, choices));
  const joint = (bone: Bone): Vector => pose.frame(bone).position;
  const metres = { amount: 1 / metre, unit: "m" } as const, degrees = { amount: 1 / degree, unit: "deg" } as const;

  const limits = prepare([change], count, ranges.map((): number => atMost), {
    name: (row) => `${ranges[row]!.bone}.${ranges[row]!.axis}`,
    unit: () => degrees,
    read(values): void {
      pose.range(degree, values, 0);
      for (let i: number = 0; i < ranges.length; ++i) values[i]! += lowered[i]! - held[i]!;
    },
    slope: (slopes) => pose.rangeSlope(degree, slopes, 0, count),
  });

  const kinds: number[] = [];
  /** The hold or the span of each row, for its name. */
  const names: string[] = [];
  for (const { bone, exact, target, attitude } of demand.holds)
    for (const asked of [...target ? ["place"] : [], ...attitude ? ["attitude"] : []])
      for (let i: number = 0; i < 3; ++i) {
        kinds.push(exact ? equal : preferred);
        names.push(`${bone}.${asked}`);
      }
  const stretched: number = kinds.length;
  for (const { bone } of spans) {
    kinds.push(atMost);
    names.push(`${bone}.span`);
  }
  // The columns of this body, then those of the bodies that carry a hold, then what is free.
  const starts = new Map<number, number>([[actor, 0]]);
  let width: number = count;
  for (const carrier of carriers) if (carrier && !starts.has(carrier.actor)) {
    starts.set(carrier.actor, width);
    width += carrier.count;
  }
  /** First column of each freedom. */
  const loose = new Map<string, number>();
  for (const id of free) {
    loose.set(id, width);
    width += choices.get(id)!.length;
  }
  const grips = prepare([...[...starts.keys()].map((who): IBodySource.IColumn => ({ type: "change", actor: who })),
    ...free.map((id): IBodySource.IColumn => ({ type: "free", id }))], width, kinds, {
    name: (row) => names[row]!,
    unit: (row) => names[row]!.endsWith(".attitude") ? degrees : metres,
    read(values): void {
      let row: number = 0;
      for (const [i, { frame: { position, rotation } }] of places().entries()) {
        const { bone, local, facing, target, attitude } = demand.holds[i]!;
        if (target) {
          const point: Vector = pose.point(bone, local);
          for (const axis of COMPONENTS) values[row++] = metre * (point[axis] - position[axis]);
        }
        if (!attitude) continue;
        const turn: Vector = turnVector(rotation, Q.multiply(pose.frame(bone).rotation, facing));
        for (const axis of COMPONENTS) values[row++] = degree * turn[axis] / Q.DEG2RAD;
      }
      for (const { bone, root, span } of spans) values[row++] = metre * (V.distance(joint(bone), joint(root)) - span);
    },
    slope(slopes): void {
      let row: number = 0;
      for (const [i, { frame: { position, rotation }, screws }] of places().entries()) {
        const { bone, local, facing, target, attitude } = demand.holds[i]!;
        const carrier: IBodyCarrier | null = carriers[i]!;
        const other: number = carrier ? starts.get(carrier.actor)! : 0;
        if (target) {
          const point: Vector = pose.point(bone, local);
          for (const axis of AXES) {
            pose.pointSlope(bone, point, axis, metre, slopes, row);
            // The place is fixed to its carrier, so it moves as a point of it.
            carrier?.pose.pointSlope(carrier.bone, position, axis, -metre, slopes, row + other);
            for (const { id, motion, travel } of screws) slopes[row + loose.get(id)! + motion]! -= metre * dot(axis, travel);
            row += width;
          }
        }
        if (!attitude) continue;
        const shown: Rotation = Q.multiply(pose.frame(bone).rotation, facing);
        const back: Rotation = Q.multiply(rotation, Q.inverse(shown));
        for (const about of turnRateRows(turnVector(rotation, shown))) {
          pose.turnSlope(bone, about, degree, slopes, row);
          // A turn of the place is seen through what the part is still off by.
          const seen: Vector = Q.rotateVector(back, about);
          carrier?.pose.turnSlope(carrier.bone, seen, -degree, slopes, row + other);
          for (const { id, motion, turn } of screws) slopes[row + loose.get(id)! + motion]! -= degree / Q.DEG2RAD * dot(seen, turn);
          row += width;
        }
      }
      for (const { bone, root } of spans) {
        const far: Vector = joint(bone), near: Vector = joint(root);
        const away: Vector = V.normalize(V.subtract(far, near));
        pose.pointSlope(bone, far, away, metre, slopes, row);
        pose.pointSlope(root, near, V.scale(away, -1), metre, slopes, row);
        row += width;
      }
    },
    bend(forces, matrix): void {
      let row: number = 0;
      const next = (rows: readonly Vector[]): Vector =>
        rows.reduce((sum, along) => V.addScaled(sum, along, forces[row++]!), { x: 0, y: 0, z: 0 });
      for (const [i, { frame: { position, rotation } }] of places().entries()) {
        const { bone, local, facing, target, attitude } = demand.holds[i]!;
        const carrier: IBodyCarrier | null = carriers[i]!;
        const other: number = carrier ? starts.get(carrier.actor)! * (width + 1) : 0;
        if (target) {
          const force: Vector = next(AXES);
          pose.pointBend(bone, pose.point(bone, local), force, metre, matrix, 0, width);
          carrier?.pose.pointBend(carrier.bone, position, force, -metre, matrix, other, width);
        }
        if (!attitude) continue;
        const shown: Rotation = Q.multiply(pose.frame(bone).rotation, facing);
        const about: Vector = next(turnRateRows(turnVector(rotation, shown)));
        pose.turnBend(bone, about, degree, matrix, 0, width);
        carrier?.pose.turnBend(carrier.bone, Q.rotateVector(Q.multiply(rotation, Q.inverse(shown)), about), -degree, matrix, other, width);
      }
      for (const { bone, root } of spans) {
        const far: Vector = joint(bone), near: Vector = joint(root);
        const force: Vector = next([V.normalize(V.subtract(far, near))]);
        pose.pointBend(bone, far, force, metre, matrix, 0, width);
        pose.pointBend(root, near, force, -metre, matrix, 0, width);
      }
    },
  });

  // A body bears on something or flies: the edges of its support, or its path and then its turning.
  const carried = flight ? [] : loads;
  /** First column of each body that is borne. */
  const beside: readonly number[] = carried.map((_, i) => carried.slice(0, i).reduce((sum, load) => sum + load.count, count));
  const across: number = carried.reduce((sum, load) => sum + load.count, count);
  const balance = prepare([change, ...carried.map((load): IBodySource.IColumn => ({ type: "change", actor: load.actor }))],
    across, flight ? new Array<number>(6).fill(equal) : support.map((): number => atMost), {
    name: (row) => !flight ? "balance" : row < 3 ? "flight" : "flight.turn",
    unit: (row) => flight && row >= 3 ? degrees : metres,
    read(values): void {
      if (!flight) {
        for (const [i, beyond] of tipping(whole()).entries()) values[i] = metre * beyond;
        return;
      }
      const centre: Vector = pose.centre();
      for (const [i, axis] of COMPONENTS.entries()) values[i] = metre * (centre[axis] - entered[axis]);
      flight.read(degree / Q.DEG2RAD, values, 3);
    },
    slope(slopes): void {
      if (!flight) {
        for (const [i, { normal }] of support.entries()) wholeSlope(normal, metre, slopes, i * across);
        return;
      }
      for (const [i, axis] of AXES.entries()) pose.centreSlope(axis, metre, slopes, i * count);
      flight.slope(degree / Q.DEG2RAD, slopes, 3 * count, count);
    },
    bend(forces, matrix): void {
      if (flight) {
        pose.centreBend({ x: forces[0]!, y: forces[1]!, z: forces[2]! }, metre, matrix, 0, count);
        return;
      }
      wholeBend(support.reduce((sum, { normal }, i) => V.addScaled(sum, normal, forces[i]!), { x: 0, y: 0, z: 0 }), metre, matrix);
    },
  });
  /** The common mass centre as the poses show it. */
  const whole = (): Vector => weigh(loads.map((load) => load.pose.centre()));
  /** Metres that a mass centre is beyond each edge of the support, over what it may keep of a lean. */
  const tipping = (centre: Vector): number[] => support.map(({ normal, offset }, i) => dot(normal, centre) - offset - leans[i]!);
  function wholeSlope(along: Vector, scale: number, slopes: Float64Array, row: number): void {
    pose.centreSlope(along, scale * tools.mass / borne, slopes, row);
    for (const [k, load] of carried.entries()) load.pose.centreSlope(along, scale * load.mass / borne, slopes, row + beside[k]!);
  }
  function wholeBend(force: Vector, scale: number, matrix: Float64Array): void {
    pose.centreBend(force, scale * tools.mass / borne, matrix, 0, across);
    for (const [k, load] of carried.entries())
      load.pose.centreBend(force, scale * load.mass / borne, matrix, beside[k]! * (across + 1), across);
  }
  // The place is only sought, so no limit gives way to it.
  const settled = prepare(balance.columns, across, LEVEL.map((): number => preferred), {
    name: () => "balance",
    unit: () => ({ amount: 1 / AIM, unit: "m" }),
    read(values): void {
      const centre: Vector = whole();
      for (const [i, axis] of LEVEL.entries()) values[i] = AIM * (centre[axis] - aimed![axis]);
    },
    slope(slopes): void {
      wholeSlope(AXES[0]!, AIM, slopes, 0);
      wholeSlope(AXES[2]!, AIM, slopes, across);
    },
    bend: (forces, matrix) => wholeBend({ x: forces[0]!, y: 0, z: forces[1]! }, AIM, matrix),
  });
  // What the body bears leans with it.
  const lean = sought && prepare([change], count, LEVEL.map((): number => preferred), {
    name: () => "lean",
    unit: () => metres,
    read(values): void {
      const centre: Vector = pose.centre();
      for (const [i, axis] of LEVEL.entries()) values[i] = metre * (centre[axis] - sought[axis]);
    },
    slope(slopes): void {
      pose.centreSlope(AXES[0]!, metre, slopes, 0);
      pose.centreSlope(AXES[2]!, metre, slopes, count);
    },
    bend: (forces, matrix) => pose.centreBend({ x: forces[0]!, y: 0, z: forces[1]! }, metre, matrix, 0, count),
  });
  // A planned place has the lean in it already, so only one of the two is asked for.
  const sources: readonly IBodySource[] = [limits, grips, balance, ...apart.map(({ source }) => source),
    ...lean ? [askedWhile(lean, () => !aimed)] : [], askedWhile(settled, () => !!aimed)];
  /**
   * The mass centre under the change and the rate followed last. The capture point
   * reads how the centre moves within a millisecond, so it is read before the
   * limbs are brought to their places, which would count as speed.
   */
  let seen: IBodyCentre.IState = { at: entered, outside: -Infinity, edges: [] };
  /** The change with what brings the limbs to their places. */
  const settling: Float64Array = new Float64Array(count);
  /** The common mass centre, which a body in flight has no say in. */
  const centre: IBodyCentre | null = flight ? null : {
    read: () => seen,
    aim(place): void {
      aimed = place;
    },
    aimed: () => aimed,
  };

  /** The share that each limit takes. A limit on both sides has a share for each of them. */
  function shares(): number[] {
    const list: number[] = [];
    const both = (share: number): void => { list.push(share, -share); };
    const { values: bent } = limits.open();
    limits.read();
    for (let i: number = 0; i < ranges.length; ++i)
      list.push((bent[i]! + held[i]! - Math.max(0, taken[i]!)) / (degree * Rom.ROM_TOLERANCE));
    const { values: off } = grips.open();
    grips.read();
    let row: number = 0;
    for (const { exact, target, attitude } of demand.holds) for (const unit of [
      ...target ? [metre * Film.FILM_REFINEMENT] : [], ...attitude ? [degree * Film.FILM_REFINEMENT_ANGLE] : []])
      for (let i: number = 0; i < 3; ++i, ++row) if (exact) both(off[row]! / (unit * COMPONENT));
    const placed = touches.some(({ target }) => !target) ? places() : [];
    for (const { bone, local, target, bound, hold } of touches) {
      const point: Vector = pose.point(bone, local);
      const wanted: Vector = target ?? Rigid.preparePoint(placed[hold]!.frame)(local);
      for (const axis of COMPONENTS) both((point[axis] - wanted[axis]) / (bound * COMPONENT));
    }
    for (let i: number = stretched; i < off.length; ++i) list.push(off[i]! / (metre * Film.FILM_REFINEMENT));
    const { values: leant } = balance.open();
    balance.read();
    // The edges of a support come and go with the sole, so they count as one limit.
    if (support.length) list.push(leant.subarray(0, support.length)
      .reduce((most, value) => Math.max(most, value), -Infinity) / (metre * Film.FILM_REFINEMENT));
    if (flight) for (let i: number = 0; i < 6; ++i)
      both(leant[i]! / ((i < 3 ? metre * Film.FILM_REFINEMENT : degree * Film.FILM_REFINEMENT_ANGLE) * COMPONENT));
    for (const item of apart) list.push(item.share());
    if (capture) list.push(capture.share(seen.outside));
    return list;
  }
  /** The limit of each share, in their order. */
  function limitNames(): string[] {
    const both = (name: string): string[] => [`${name}+`, `${name}-`];
    return [
      ...ranges.map(({ bone, axis, side }) => `${bone}.${axis}.${side}`),
      ...demand.holds.flatMap(({ bone, exact, target, attitude }) => !exact ? [] :
        [...target ? ["place"] : [], ...attitude ? ["attitude"] : []].flatMap((asked) =>
          COMPONENTS.flatMap((axis) => both(`${bone}.${asked}.${axis}`)))),
      ...touches.flatMap(({ bone }, i) => COMPONENTS.flatMap((axis) => both(`${bone}.contact.${i}.${axis}`))),
      ...spans.map(({ bone }) => `${bone}.span`),
      ...support.length ? ["support"] : [],
      ...flight ? [0, 1, 2, 3, 4, 5].flatMap((i) => both(`flight.${i}`)) : [],
      ...apart.map((_, i) => i ? "ground" : "apart"),
      ...capture ? ["capture"] : [],
    ];
  }
  return {
    sources, shares, names: limitNames(), apart, free, centre,
    /** Whether the limit that reads the rate of the change is passed. */
    hurried: (): boolean => !!capture && capture.share(seen.outside) > 1,
    /** Show the reference changed, by the changes of all actors. */
    move: (changes: readonly Float64Array[]): void => pose.move(changes[actor]!, 0),
    /** Take the rates of the changes along, and read the mass centre under both. */
    follow(changes: readonly Float64Array[], rates: readonly Float64Array[]): void {
      settling.set(changes[actor]!);
      capture?.follow(changes, rates);
      const at: Vector = whole();
      seen = { at, outside: capture?.outside() ?? -Infinity, edges: [...capture?.edges() ?? [],
        ...tipping(at).map((beyond, i) => ({ normal: support[i]!.normal, seconds: 0, beyond }))] };
    },
    /**
     * Bring the held limbs the rest of the way to their places, as playback does.
     *
     * @param brought Whether those that a part of a body carries, which has to be at its own place first.
     * @returns Whether a limb was off by what film shows.
     */
    settle(brought: boolean): boolean {
      if (!demand.holds.some((_, i) => brought === !!carriers[i])) return false;
      let led: boolean = false;
      for (const [i, { frame }] of places().entries())
        if (brought === !!carriers[i] && tools.place(pose, settling, demand.holds[i]!, frame)) led = true;
      return led;
    },
  };

  /** One source over fixed rows, whose slopes are kept from the first solve on. */
  function prepare(columns: IBodySource["columns"], span: number, rows: readonly number[], law: Pick<IBodySource, "name" | "unit"> & {
    read(values: Float64Array): void;
    slope(slopes: Float64Array): void;
    bend?(forces: Float64Array, matrix: Float64Array): void;
  }): IBodySource {
    const kinds: Uint8Array = Uint8Array.from(rows);
    const values: Float64Array = new Float64Array(rows.length);
    let slopes: Float64Array | null = null;
    return {
      columns, name: law.name, unit: law.unit,
      open: () => ({ kinds, values, get slopes(): Float64Array {
        slopes ??= new Float64Array(rows.length * span);
        return slopes;
      } }),
      read: () => law.read(values),
      slope(): void {
        slopes!.fill(0);
        law.slope(slopes!);
      },
      ...law.bend ? { bend: law.bend } : {},
    };
  }
}

/** A source whose rows count only while they are asked for. */
function askedWhile(source: IBodySource, asked: () => boolean): IBodySource {
  return { ...source, open: () => asked() ? source.open() : NOTHING };
}

function dot(a: Vector, b: Vector): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
