import { AutoMovieHumanoidSurfaceRegions } from "@automovie/human";
import { AutoMovieKinematicsScheduleCut } from "@automovie/kinematics";
import LZString from "lz-string";
import { SavedMotionNames } from "./package/SavedMotionNames";
import type { IPlaygroundComposition } from "./structures/IPlaygroundComposition";

/**
 * The composition in the page's address, so a link reproduces a performance.
 *
 * The composition is JSON, compressed with lz-string, in the fragment under the
 * key `c`. The query is left to the inspector, which keeps its own request
 * there and refuses a key it does not know.
 */
export namespace PlaygroundAddress {
  /** The composition format version this page writes and reads. */
  export const VERSION: IPlaygroundComposition["version"] = 3;

  /** The fragment key the composition is kept under. */
  const KEY: string = "c";

  /**
   * Write a composition as a fragment.
   *
   * @param composition The composition.
   * @returns The fragment, with its leading `#`.
   * @throws {Error} When the version, a cut or an authored impulse is invalid.
   */
  export function encode(composition: IPlaygroundComposition): string {
    if (composition.version !== VERSION)
      throw new Error(
        `The address carries a composition of version ${String(composition.version)}; this page reads version ${VERSION}`,
      );
    admitForces(composition);
    validateCuts(composition);
    return `#${KEY}=${LZString.compressToEncodedURIComponent(JSON.stringify(composition))}`;
  }

  /**
   * Read the composition of a fragment.
   *
   * @param hash The address's fragment, with or without its leading `#`.
   * @returns The composition, with every motion saved under an earlier name
   *   under its present one, or null when the fragment carries none.
   * @throws {Error} When the fragment's composition or a cut cannot be read, or
   *   is of another version, naming the version it needs.
   */
  export function decode(hash: string): IPlaygroundComposition | null {
    const text: string | null = new URLSearchParams(
      hash.startsWith("#") ? hash.slice(1) : hash,
    ).get(KEY);
    if (text === null || text === "") return null;

    let value: unknown;
    try {
      value = JSON.parse(
        LZString.decompressFromEncodedURIComponent(text) ?? "",
      );
    } catch (cause) {
      throw new Error("The address carries a composition that cannot be read", { cause });
    }
    if (typeof value !== "object" || value === null)
      throw new Error("The address carries a composition that cannot be read");

    const version: unknown = (value as IVersionedAddress).version;
    if (version !== VERSION)
      throw new Error(
        `The address carries a composition of version ${String(version)}; this page reads version ${VERSION}`,
      );
    const composition: IPlaygroundComposition = value as IPlaygroundComposition;
    if (
      typeof composition.seed !== "string" ||
      !Array.isArray(composition.performers) ||
      !composition.performers.every(performer) ||
      !Array.isArray(composition.mutuals) ||
      !composition.mutuals.every(
        (mutual: unknown): boolean =>
          record(mutual) &&
          typeof mutual.name === "string" &&
          record(mutual.cast) &&
          record(mutual.params),
      ) ||
      (composition.objects !== undefined &&
        !(Array.isArray(composition.objects) && composition.objects.every(object))) ||
      (composition.garments !== undefined &&
        !(Array.isArray(composition.garments) && composition.garments.every(garment))) ||
      (composition.entityMotion !== undefined &&
        !entityMotion(composition.entityMotion)) ||
      (composition.water !== undefined &&
        (composition.entityMotion !== undefined ||
          !Array.isArray(composition.water) ||
          !composition.water.every((law: unknown): boolean =>
            record(law) && law.name === "AutoMovieMotionWave.ocean" &&
            token(law.subject) && record(law.params),
          )))
    )
      throw new Error("The address carries a composition that cannot be read");
    admitForces(composition);
    validateCuts(composition);
    return SavedMotionNames.composition(composition);
  }

  /** Check the stored entity-motion envelope before preparing any law. */
  function entityMotion(value: unknown): boolean {
    return record(value) && numeric(value.end) && Array.isArray(value.laws) &&
      value.laws.every((law: unknown): boolean =>
        record(law) && token(law.name) && token(law.subject) && record(law.params),
      ) && (value.groups === undefined || (Array.isArray(value.groups) &&
        value.groups.every((law: unknown): boolean => record(law) && token(law.name) &&
          Array.isArray(law.subjects) && law.subjects.every(token) && record(law.params),
        )
      )) && (value.water === undefined || (Array.isArray(value.water) &&
        value.water.every((law: unknown): boolean =>
          record(law) && token(law.name) && token(law.subject) && record(law.params),
        ))) && (value.cloth === undefined || (record(value.cloth) &&
          token(value.cloth.subject) &&
          value.cloth.name === "AutoMovieMotionCloth.capsuleExchange" &&
          token(value.cloth.capsule) && vector(value.cloth.velocity)));
  }

  /** Whether a value names a garment the page cuts and the performer it is cut for. */
  function garment(value: unknown): boolean {
    return record(value) && token(value.subject) && value.kind === "trousers" && token(value.wearer);
  }

  /** Validate every tagged cut in a composition and its nested overlays. */
  function validateCuts(composition: IPlaygroundComposition): void {
    for (const person of composition.performers)
      for (const act of person.actions) validateActionCut(act);
  }

  /** Validate one action's cut and every action nested in its overlays. */
  function validateActionCut(action: IPlaygroundComposition.IAction): void {
    if (action.until !== undefined)
      AutoMovieKinematicsScheduleCut.normalize(action.until);
    if (action.over !== undefined)
      for (const nested of action.over) validateActionCut(nested);
  }

  /**
   * Refuse malformed impulses before JSON or playback can discard them.
   */
  function admitForces(composition: IPlaygroundComposition): void {
    if (composition.forces === undefined) return;
    if (
      !Array.isArray(composition.forces) ||
      !composition.forces.every(
        (value: unknown): boolean =>
          impulse(value) &&
          record(value) &&
          composition.performers.some(
            (person: IPlaygroundComposition.IPerformer): boolean =>
              person.subject === value.subject,
          ),
      )
    )
      throw new Error(
        "The address carries an authored impulse that cannot be read",
      );
  }

  /** Whether a value is a plain object, which every record of a composition is. */
  function record(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  /**
   * Whether a subject or anatomical token names something rather than empty
   * text.
   */
  function token(value: unknown): value is string {
    return typeof value === "string" && value.trim().length !== 0;
  }

  /**
   * Whether a parsed JSON value is a number; JSON grammar admits no NaN or
   * Infinity.
   */
  function numeric(value: unknown): boolean {
    return typeof value === "number";
  }

  /**
   * Whether a value is a finite world vector, so damaged impulse data cannot
   * turn into an unforced stance.
   */
  function vector(value: unknown): boolean {
    return (
      record(value) &&
      ["x", "y", "z"].every((axis: string): boolean => numeric(value[axis]))
    );
  }

  /**
   * Check the serialized shape; the public type owns the authored region and
   * bone vocabulary.
   */
  function impulse(value: unknown): boolean {
    return (
      record(value) &&
      value.kind === "impulse" &&
      token(value.subject) &&
      numeric(value.time) &&
      site(value.at) &&
      vector(value.impulse)
    );
  }

  /** Whether a force site is a tagged region or bone point. */
  function site(value: unknown): boolean {
    if (!record(value)) return false;
    if (value.type === "region") return token(value.region);
    return value.type === "bone" && token(value.bone) && vector(value.point);
  }

  /**
   * Whether a value has the members the editor reads of an action, through the
   * actions performed over it.
   */
  function action(value: unknown): boolean {
    return (
      record(value) &&
      typeof value.name === "string" &&
      record(value.params) &&
      (value.catching === undefined ||
        (record(value.catching) &&
          typeof value.catching.prop === "string" &&
          Array.isArray(value.catching.hands) &&
          value.catching.hands.every((hand) => hand === "left" || hand === "right"))) &&
      (value.over === undefined ||
        (Array.isArray(value.over) && value.over.every(action)))
    );
  }

  /** Whether a value is a quaternion's four numbers. */
  function quaternion(value: unknown): boolean {
    return (
      record(value) &&
      ["x", "y", "z", "w"].every(
        (k: string): boolean => typeof value[k] === "number",
      )
    );
  }

  /** Admit a serialized native path before the SDK validates its geometry. */
  function trajectory(value: unknown): boolean {
    return (
      record(value) &&
      (value.kind === undefined || value.kind === "trajectory") &&
      numeric(value.cruise) &&
      Array.isArray(value.legs) &&
      value.legs.every(
        (leg: unknown): boolean =>
          record(leg) &&
          (leg.kind === "straight"
            ? numeric(leg.length)
            : leg.kind === "turn" && numeric(leg.radius) && numeric(leg.angle)),
      ) &&
      ["acceleration", "deceleration", "startSpeed", "endSpeed"].every(
        (field: string): boolean =>
          value[field] === undefined || numeric(value[field]),
      ) &&
      (value.at === undefined || seconds(value.at)) &&
      (value.water === undefined || token(value.water)) &&
      (value.row === undefined ||
        (record(value.row) && numeric(value.row.stroke) &&
          numeric(value.row.driveEnd) && numeric(value.row.recoveryStart) &&
          numeric(value.row.bladeClearance) &&
          numeric(value.row.catch) && numeric(value.row.finish) &&
          record(value.row.slip) &&
          numeric(value.row.slip.catch) && numeric(value.row.slip.finish) &&
          record(value.row.rhythm) &&
          numeric(value.row.rhythm.slope) && numeric(value.row.rhythm.intercept) &&
          numeric(value.row.rhythm.minimum) && numeric(value.row.rhythm.maximum))) &&
      (value.speeds === undefined ||
        (Array.isArray(value.speeds) && value.speeds.every(numeric)))
    );
  }

  /**
   * Admit a film second or the action instants it is the latest of
   * (`IPlaygroundComposition.Seconds`).
   */
  function seconds(value: unknown): boolean {
    return (
      numeric(value) ||
      (Array.isArray(value) &&
        value.length !== 0 &&
        value.every(
          (instant: unknown): boolean =>
            record(instant) &&
            typeof instant.of === "string" &&
            typeof instant.event === "string" &&
            (instant.offset === undefined || numeric(instant.offset)),
        ))
    );
  }

  function objectParameter(value: unknown): boolean {
    return typeof value === "number" || typeof value === "string" ||
      (Array.isArray(value) && value.every(numeric)) ||
      (record(value) && Object.values(value).every(objectParameter));
  }

  /** Whether a value has the shape of a gait table. The compiler judges what the table says. */
  function gaits(value: unknown): value is NonNullable<IPlaygroundComposition.IObject["gait"]> {
    function measures(entry: unknown): boolean {
      return record(entry) && Object.values(entry).every(numeric);
    }
    return (
      record(value) &&
      Array.isArray(value.limbs) &&
      value.limbs.every((limb: unknown): boolean =>
        record(limb) && token(limb.effector) && token(limb.pair) &&
        (limb.side === "left" || limb.side === "right")) &&
      Array.isArray(value.order) &&
      value.order.every(token) &&
      record(value.gaits) &&
      Object.values(value.gaits).every((gait: unknown): boolean =>
        record(gait) &&
        Array.isArray(gait.rows) &&
        gait.rows.every((row: unknown): boolean =>
          record(row) && ["speed", "stride", "deviation", "stance"].every((name) => numeric(row[name]))) &&
        measures(gait.phases) &&
        (gait.change === undefined || (record(gait.change) && token(gait.change.type))) &&
        numeric(gait.bob) &&
        record(gait.nod) && numeric(gait.nod.range) && token(gait.nod.timing) &&
        measures(gait.fold) &&
        measures(gait.lift)) &&
      numeric(value.reference) &&
      (value.scaling === undefined || value.scaling === "absolute") &&
      numeric(value.hysteresis) &&
      measures(value.follow)
    );
  }

  function object(value: unknown): value is IPlaygroundComposition.IObject {
    return (
      record(value) &&
      typeof value.subject === "string" &&
      typeof value.producer === "string" &&
      (value.kind === undefined || typeof value.kind === "string") &&
      (value.seed === undefined || typeof value.seed === "number") &&
      (value.params === undefined ||
        (record(value.params) && Object.values(value.params).every(objectParameter))) &&
      typeof value.x === "number" &&
      typeof value.z === "number" &&
      (value.y === undefined || typeof value.y === "number") &&
      (value.rotation === undefined || quaternion(value.rotation)) &&
      (value.gait === undefined || gaits(value.gait)) &&
      (value.trajectory === undefined || trajectory(value.trajectory)) &&
      (value.tow === undefined || (record(value.tow) && value.trajectory === undefined &&
        token(value.tow.leader) && token(value.tow.site))) &&
      (value.joints === undefined ||
        (value.trajectory !== undefined &&
          record(value.joints) &&
          Object.values(value.joints).every(
            (keys: unknown) =>
              Array.isArray(keys) &&
              keys.every(
                (key: unknown) =>
                  record(key) && seconds(key.seconds) && numeric(key.value),
              ),
          ))) &&
      (value.worn === undefined ||
        // A piece fitted to its wearer names at most the side it covers; its
        // kind names the bone.
        (record(value.worn) &&
          typeof value.worn.subject === "string" &&
          value.worn.slot === undefined &&
          (value.worn.side === undefined ||
            value.worn.side === "left" ||
            value.worn.side === "right") &&
          value.worn.bone === undefined &&
          value.worn.offset === undefined &&
          value.worn.contact === undefined &&
          value.worn.hip === undefined) ||
        (record(value.worn) &&
          typeof value.worn.subject === "string" &&
          value.worn.slot === undefined &&
          typeof value.worn.bone === "string" &&
          record(value.worn.offset) &&
          record(value.worn.offset.position) &&
          ["x", "y", "z"].every(
            (k: string): boolean =>
              typeof (value.worn as IWornPosition).offset.position[k] === "number",
          ) &&
          quaternion(value.worn.offset.rotation) &&
          (value.worn.contact === undefined ||
            (value.worn.hip === undefined && record(value.worn.contact) &&
              typeof value.worn.contact.site === "string" &&
              typeof value.worn.contact.region === "string" &&
              Object.hasOwn(AutoMovieHumanoidSurfaceRegions.TABLE, value.worn.contact.region))) &&
          (value.worn.hip === undefined ||
            (record(value.worn.hip) &&
              (value.worn.hip.side === "left" ||
                value.worn.hip.side === "right") &&
              numeric(value.worn.hip.height) &&
              numeric(value.worn.hip.ahead) &&
              numeric(value.worn.hip.room) &&
              record(value.worn.hip.mouth) &&
              ["x", "y", "z"].every((k: string): boolean =>
                numeric(
                  (value.worn as IWornMouth)
                    .hip.mouth[k],
                ),
              ))))) &&
      (value.fixed === undefined || typeof value.fixed === "boolean") &&
      (value.sheath === undefined ||
        (record(value.sheath) &&
          value.worn === undefined &&
          ["carrier", "mouth", "tip", "handle"].every(
            (k: string): boolean =>
              typeof (value.sheath as Record<string, unknown>)[k] === "string",
          ) &&
          typeof value.sheath.clearance === "number")) &&
      (value.mounted === undefined ||
        (record(value.mounted) &&
          value.sheath === undefined &&
          value.worn === undefined &&
          typeof value.mounted.prop === "string" &&
          typeof value.mounted.point === "string" &&
          record(value.mounted.offset) &&
          vector(value.mounted.offset.position) &&
          quaternion(value.mounted.offset.rotation))) &&
      (value.soft === undefined ||
        (value.worn === undefined && value.fixed !== true &&
          value.mounted === undefined && value.sheath === undefined &&
          value.trajectory === undefined && value.tow === undefined &&
          value.joints === undefined &&
          textile(value.soft))) &&
      typeof value.yaw === "number"
    );
  }

  /** Check the saved shape and let the native solver admit the numbers. */
  function textile(value: unknown): boolean {
    const material = (row: unknown): row is Record<string, unknown> =>
      record(row) && ["structural", "shear", "bend"].every((name) => numeric(row[name]));
    return record(value) &&
      numeric(value.columns) && numeric(value.rows) && numeric(value.friction) &&
      (value.staff === undefined || token(value.staff)) &&
      record(value.solver) && vector(value.solver.gravity) &&
      ["fixedStepDuration", "drag", "iterations", "referenceSpeed", "maxSteps"].every(
        (name) => numeric((value.solver as Record<string, unknown>)[name]),
      ) &&
      material(value.solver.stiffness) &&
      (value.solver.compliance === undefined || value.solver.compliance === null ||
        (material(value.solver.compliance) &&
          (value.solver.compliance.dihedral === undefined ||
            value.solver.compliance.dihedral === null ||
            numeric(value.solver.compliance.dihedral)))) &&
      (value.anchors === undefined ||
        (Array.isArray(value.anchors) && value.anchors.every((anchor: unknown) =>
          record(anchor) && token(anchor.id) && numeric(anchor.particle) &&
          (anchor.position === null || vector(anchor.position)) &&
          (anchor.binding === undefined || (record(anchor.binding) &&
            (anchor.binding.kind === "site"
              ? token(anchor.binding.prop) && token(anchor.binding.site)
              : vector(anchor.binding.offset) &&
                (anchor.binding.kind === "node" && token(anchor.binding.node) ||
                  anchor.binding.kind === "actor-bone" && token(anchor.binding.actor) && token(anchor.binding.bone))))),
        ))) &&
      (value.colliders === undefined ||
        (Array.isArray(value.colliders) && value.colliders.every(textileCollider)));
  }

  /** Validate the JSON shape of the solver's static and actor-bound colliders. */
  function textileCollider(value: unknown): boolean {
    if (!record(value) || !token(value.id)) return false;
    switch (value.kind) {
      case "plane": return vector(value.normal) && numeric(value.offset);
      case "sphere": return vector(value.center) && numeric(value.radius);
      case "box": return vector(value.min) && vector(value.max);
      case "body-capsule":
        return token(value.actor) && record(value.capsule) &&
          token(value.capsule.from) && token(value.capsule.to) && numeric(value.capsule.radius);
      default: return false;
    }
  }

  /** Whether a value has the members the editor reads of a performer. */
  function performer(value: unknown): boolean {
    return (
      record(value) &&
      typeof value.subject === "string" &&
      typeof value.body === "string" &&
      typeof value.x === "number" &&
      typeof value.z === "number" &&
      (value.y === undefined || typeof value.y === "number") &&
      typeof value.yaw === "number" &&
      typeof value.proficiency === "string" &&
      Array.isArray(value.actions) &&
      value.actions.every(action)
    );
  }

  interface IVersionedAddress {
    version?: unknown;
  }

  interface IPositionRecord {
    position: Record<string, unknown>;
  }

  interface IWornPosition {
    offset: IPositionRecord;
  }

  interface IMouthRecord {
    mouth: Record<string, unknown>;
  }

  interface IWornMouth {
    hip: IMouthRecord;
  }
}
