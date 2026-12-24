import { AutoMovieHumanoidSurfaceRegions } from "@automovie/human";
import type { IAutoMovieConstraintError, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieKinematicsScheduleCut } from "@automovie/kinematics";
import LZString from "lz-string";
import { PlaygroundConstraintRefusal } from "./package/PlaygroundConstraintRefusal";
import { SavedMotionNames } from "./package/SavedMotionNames";
import { savedTrousers } from "./package/savedTrousers";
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

  /** An object of the saved JSON. */
  type Fields = Record<string, unknown>;

  /** Report a saved value that cannot be read and what becomes of it. */
  type Lose = (path: string, value: unknown, outcome: string) => void;

  /** Whether a member can be read beside the members kept before it. */
  type Test = (value: unknown, kept: Readonly<Fields>) => boolean;

  /**
   * Write a composition as a fragment.
   *
   * @param composition The composition.
   * @returns The fragment, with its leading `#`.
   */
  export function encode(composition: IPlaygroundComposition): string {
    return `#${KEY}=${LZString.compressToEncodedURIComponent(JSON.stringify(composition))}`;
  }

  /**
   * Read the composition of a fragment.
   *
   * A part that cannot be read is left out with a finding, and the rest is the
   * composition: one malformed impulse or object does not lose the film.
   *
   * @param hash The address's fragment, with or without its leading `#`.
   * @returns The composition, with every motion saved under an earlier name
   *   under its present one, and a finding for each part left out. The value is
   *   null when the fragment carries no composition, and a failure when what it
   *   carries is none or is of another version, which the finding names.
   */
  export function decode(
    hash: string,
  ): IAutoMovieResult<IPlaygroundComposition | null, IAutoMovieConstraintError> {
    const text: string | null = new URLSearchParams(
      hash.startsWith("#") ? hash.slice(1) : hash,
    ).get(KEY);
    if (text === null || text === "") return { success: true, value: null };

    let saved: unknown;
    try {
      saved = JSON.parse(LZString.decompressFromEncodedURIComponent(text) ?? "");
    } catch {
      saved = null;
    }
    if (!record(saved))
      return PlaygroundConstraintRefusal.unavailable(
        "composition", KEY, saved,
        "The address carries a composition that cannot be read.",
        "Open an address that this gallery wrote.",
      );
    if (saved.version !== VERSION)
      return PlaygroundConstraintRefusal.unavailable(
        "composition", "version", saved.version,
        `The address carries a composition of version ${String(saved.version)}; this page reads version ${VERSION}.`,
        "Save the composition again and open its new address.",
      );
    const errors: IAutoMovieConstraintError[] = [];
    const value: IPlaygroundComposition = SavedMotionNames.composition(
      compose(saved, (path, lost, outcome): void => {
        errors.push(PlaygroundConstraintRefusal.finding(
          record(lost) && token(lost.subject) ? lost.subject : "composition", path, lost,
          `The saved ${path} cannot be read, so ${outcome}.`,
          "Save this part again in the form of the composition.",
        ));
      }),
    );
    return errors.length === 0 ? { success: true, value } : { success: false, value, errors };
  }

  /** Keep every part of a saved composition that can be read. */
  function compose(saved: Fields, lose: Lose): IPlaygroundComposition {
    const { seed, performers, mutuals, objects, garments, forces, entityMotion, water, ...rest } = saved;
    if (typeof seed !== "string") lose("seed", seed, "the empty text is the seed");
    const people: Fields[] = each(performers, "performers", lose, (value, path) => performer(value, path, lose));
    const value: Fields = {
      ...rest,
      seed: typeof seed === "string" ? seed : "",
      performers: people,
      mutuals: each(mutuals, "mutuals", lose, (one) => admit(one, mutual)),
    };
    if (objects !== undefined)
      value.objects = each(objects, "objects", lose, (one, path) => object(one, path, lose));
    if (garments !== undefined)
      value.garments = each(garments, "garments", lose, (one) => garment(one, people));
    if (forces !== undefined)
      value.forces = each(forces, "forces", lose, (one) => admit(one, (force) =>
        impulse(force) && people.some(({ subject }): boolean => subject === force.subject)));
    if (entityMotion !== undefined) {
      const moved: Fields | null = motion(entityMotion, lose);
      if (moved === null) lose("entityMotion", entityMotion, "its things stay where they are placed");
      else value.entityMotion = moved;
    }
    if (water !== undefined) {
      // Water moves either by itself or beside other entity motion.
      if (value.entityMotion !== undefined) lose("water", water, "only the water of entityMotion moves");
      else value.water = each(water, "water", lose, (one) => admit(one, (law) =>
        law.name === "AutoMovieMotionWave.ocean" && token(law.subject) && record(law.params)));
    }
    return value as unknown as IPlaygroundComposition;
  }

  /** Read each entry of a saved list and leave out those that cannot be read. */
  function each(
    saved: unknown,
    path: string,
    lose: Lose,
    read: (value: unknown, path: string) => Fields | null,
  ): Fields[] {
    if (!Array.isArray(saved)) {
      lose(path, saved, "the list is empty");
      return [];
    }
    return saved.flatMap((value: unknown, index: number): Fields[] => {
      const at: string = `${path}[${index}]`;
      const kept: Fields | null = read(value, at);
      if (kept !== null) return [kept];
      lose(at, value, "it is left out");
      return [];
    });
  }

  /** A record that passes its test. */
  function admit(value: unknown, test: (fields: Fields) => boolean): Fields | null {
    return record(value) && test(value) ? value : null;
  }

  /**
   * Keep a record and those of its optional members that can be read. Of two
   * members that exclude each other, the one tested first stays.
   */
  function members(
    saved: Fields,
    path: string,
    lose: Lose,
    tests: readonly (readonly [name: string, test: Test])[],
  ): Fields {
    const names: ReadonlySet<string> = new Set(tests.map(([name]) => name));
    const kept: Fields = Object.fromEntries(Object.entries(saved).filter(([name]) => !names.has(name)));
    for (const [name, test] of tests) {
      const value: unknown = saved[name];
      if (value === undefined) continue;
      if (test(value, kept)) kept[name] = value;
      else lose(`${path}.${name}`, value, "the rest stands without it");
    }
    return kept;
  }

  /** Read the entity motion, movement by movement. */
  function motion(value: unknown, lose: Lose): Fields | null {
    if (!record(value) || !numeric(value.end)) return null;
    const { movements, fractures, water, ...rest } = value;
    const law = (one: Fields): boolean => token(one.name) && token(one.subject) && record(one.params);
    return {
      ...members(rest, "entityMotion", lose, [["cloth", cloth]]),
      movements: each(movements, "entityMotion.movements", lose, (one) => admit(one, moving)),
      ...(fractures === undefined ? {} : {
        fractures: each(fractures, "entityMotion.fractures", lose, (one) => admit(one, law)),
      }),
      ...(water === undefined ? {} : {
        water: each(water, "entityMotion.water", lose, (one) => admit(one, law)),
      }),
    };
  }

  /** Whether a record declares a movement of placed objects. The compiler judges what it declares. */
  function moving({ name, subjects, movement, mounts }: Fields): boolean {
    return token(name) && Array.isArray(subjects) && subjects.every(token) &&
      record(movement) && token(movement.type) &&
      (mounts === undefined || (Array.isArray(mounts) && mounts.every(offset)));
  }

  /** Whether a value is the exchange of a cloth with a capsule. */
  function cloth(value: unknown): boolean {
    return record(value) && token(value.subject) &&
      value.name === "AutoMovieMotionCloth.capsuleExchange" &&
      token(value.capsule) && vector(value.velocity);
  }

  /** Whether a record casts a mutual action. */
  function mutual({ name, cast, params }: Fields): boolean {
    return typeof name === "string" && record(cast) && record(params);
  }

  /** Read a declared garment, or cut the one that an earlier address names by its kind. */
  function garment(value: unknown, people: readonly Fields[]): Fields | null {
    if (!record(value) || !token(value.subject) || !token(value.wearer)) return null;
    const { subject, wearer, kind, layer, band, material } = value;
    if (kind === "trousers") {
      const body: unknown = people.find((person): boolean => person.subject === wearer)?.body;
      const cut = typeof body === "string" ? savedTrousers(subject, wearer, body) : null;
      return cut === null ? null : { ...cut };
    }
    return record(layer) && record(layer.garment) && layer.garment.type === "garment" &&
      Array.isArray(layer.garment.pieces) && Array.isArray(layer.garment.seams) &&
      record(layer.at) && record(layer.fabric) && numeric(layer.clearance) &&
      record(band) && token(band.joint) && (band.depth === undefined || numeric(band.depth)) &&
      record(material) && token(material.id) && record(material.baseColor)
      ? value
      : null;
  }

  /** Whether a value is a tagged cut. */
  function cut(value: unknown): boolean {
    try {
      AutoMovieKinematicsScheduleCut.normalize(value);
      return true;
    } catch {
      return false;
    }
  }

  /** Whether a value is a plain object, which every record of a composition is. */
  function record(value: unknown): value is Fields {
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

  /** Whether a value is a world vector. */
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

  /** Read an action and the actions performed over it. */
  function action(value: unknown, path: string, lose: Lose): Fields | null {
    if (!record(value) || typeof value.name !== "string" || !record(value.params)) return null;
    const { over, ...rest } = value;
    return {
      ...members(rest, path, lose, [["catching", catching], ["until", cut]]),
      ...(over === undefined ? {} : {
        over: each(over, `${path}.over`, lose, (one, at) => action(one, at, lose)),
      }),
    };
  }

  /** Whether a value names a caught prop and the hands that catch it. */
  function catching(value: unknown): boolean {
    return record(value) && typeof value.prop === "string" && Array.isArray(value.hands) &&
      value.hands.every((hand: unknown): boolean => hand === "left" || hand === "right");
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

  /** Whether a value can be a parameter of a producer, which judges it itself. */
  function parameter(value: unknown): boolean {
    return typeof value === "number" || typeof value === "string" || typeof value === "boolean" ||
      (Array.isArray(value) && value.every(numeric)) ||
      (record(value) && Object.values(value).every(parameter));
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

  /** Read a placed object with those of its members that can be read. */
  function object(value: unknown, path: string, lose: Lose): Fields | null {
    if (!record(value) || typeof value.subject !== "string" || typeof value.producer !== "string" ||
      !numeric(value.x) || !numeric(value.z) || !numeric(value.yaw)) return null;
    const { params, ...rest } = value;
    const kept: Fields = members(rest, path, lose, [
      ["kind", (kind) => typeof kind === "string"],
      ["seed", numeric],
      ["y", numeric],
      ["rotation", quaternion],
      ["gait", gaits],
      ["trajectory", trajectory],
      ["tow", (tow, { trajectory: driven }) =>
        record(tow) && driven === undefined && token(tow.leader) && token(tow.site)],
      ["joints", (joints, { trajectory: driven }) => driven !== undefined && jointKeys(joints)],
      ["worn", worn],
      ["fixed", (fixed) => typeof fixed === "boolean"],
      ["sheath", (sheath, { worn: rides }) =>
        record(sheath) && rides === undefined && numeric(sheath.clearance) &&
        ["carrier", "mouth", "tip", "handle"].every((name) => typeof sheath[name] === "string")],
      ["mounted", (mounted, { worn: rides, sheath }) =>
        record(mounted) && rides === undefined && sheath === undefined &&
        typeof mounted.prop === "string" && typeof mounted.point === "string" && offset(mounted.offset)],
      ["soft", (soft, { fixed, ...others }) =>
        fixed !== true && textile(soft) &&
        ["worn", "mounted", "sheath", "trajectory", "tow", "joints"].every((name) => others[name] === undefined)],
    ]);
    if (params === undefined) return kept;
    if (record(params))
      return {
        ...kept,
        params: members(params, `${path}.params`, lose, Object.keys(params).map((name) => [name, parameter] as const)),
      };
    lose(`${path}.params`, params, "the thing has the sizes of its family");
    return kept;
  }

  /** Whether a value holds the timed keys of driven joints. */
  function jointKeys(value: unknown): boolean {
    return record(value) && Object.values(value).every((keys: unknown): boolean =>
      Array.isArray(keys) && keys.every((key: unknown): boolean =>
        record(key) && seconds(key.seconds) && numeric(key.value)));
  }

  /** Whether a value is a placement beside another. */
  function offset(value: unknown): boolean {
    return record(value) && vector(value.position) && quaternion(value.rotation);
  }

  /** Whether a value says how a performer wears a thing. */
  function worn(value: unknown): boolean {
    if (!record(value) || typeof value.subject !== "string" || value.slot !== undefined) return false;
    const { side, bone, contact, hip } = value;
    // A piece fitted to its wearer names at most the side it covers; its kind
    // names the bone.
    if (bone === undefined)
      return (side === undefined || side === "left" || side === "right") &&
        value.offset === undefined && contact === undefined && hip === undefined;
    return typeof bone === "string" && offset(value.offset) &&
      (contact === undefined ||
        (hip === undefined && record(contact) &&
          typeof contact.site === "string" && typeof contact.region === "string" &&
          Object.hasOwn(AutoMovieHumanoidSurfaceRegions.TABLE, contact.region))) &&
      (hip === undefined ||
        (record(hip) && (hip.side === "left" || hip.side === "right") &&
          numeric(hip.height) && numeric(hip.ahead) && numeric(hip.room) && vector(hip.mouth)));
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

  /** Whether a value declares the person or the model of a performer. */
  function model(value: unknown): boolean {
    return record(value) && (value.type === "human" || value.type === "model") &&
      token(value.id) && record(value.location);
  }

  /** Read a performer and those of their actions that can be read. */
  function performer(value: unknown, path: string, lose: Lose): Fields | null {
    if (!record(value) || typeof value.subject !== "string" ||
      (typeof value.body !== "string" && !model(value.body)) ||
      !numeric(value.x) || !numeric(value.z) || !numeric(value.yaw) || typeof value.proficiency !== "string")
      return null;
    const { actions, ...rest } = value;
    return {
      ...members(rest, path, lose, [["y", numeric]]),
      actions: each(actions, `${path}.actions`, lose, (one, at) => action(one, at, lose)),
    };
  }
}
