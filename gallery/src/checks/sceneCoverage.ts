import { checkSceneTakes } from "./checkSceneTakes";
import { sceneChecks } from "./sceneChecks";

/**
 * Which named readings judge each published take.
 *
 * Every take of a played scene is admitted: it must play, keep its baked
 * duration and keep its entity motion. Only a take some check reads is judged
 * for its motion. An admitted take without a reading is unverified, never
 * passed. After Vitest's `test.fails`, where a marked test that passes fails
 * with "Expect test to fail", the ledger of unverified takes must match the
 * registered readers exactly: a new played take without a reading fails, and
 * a listed take that gains one fails until its entry is removed.
 */
export namespace sceneCoverage {
  /** A take and the names of the checks that read it. */
  export interface ITake extends checkSceneTakes.ITakeJob {
    /** One name per registered reader of this take. */
    readers: string[];
  }

  /** How a registry reads a set of published takes. */
  export interface IAudit {
    /** Readable takes, by `id:index`, with no reader and no ledger entry. */
    unlisted: string[];

    /** Ledger entries that name a take a reader now reads, or no published take. */
    stale: string[];

    /** Readers naming a scene that does not play or a take it does not publish. */
    orphans: string[];
  }

  /**
   * Played takes no check reads yet. They are admitted, so they play and
   * keep their baked duration and entity motion, but their motion is
   * unverified. Remove an entry when a reader is registered for it. Never add
   * one: a new played take needs a reader.
   */
  export const UNVERIFIED: Readonly<Record<string, readonly number[]>> = {
    "fall-and-rise": [1, 3],
    lineup: [0],
    "warm-up": [0, 1, 2, 3],
    "dance-circle": [0, 1, 2, 3],
    "court-drills": [0, 1, 2, 3],
    "gymnastics-floor": [0, 1, 2, 3],
    pool: [0, 1, 2, 3],
    "boxing-counters": [0, 1, 2, 3],
    "wrestling-scramble": [0, 1, 2, 3],
    "sabre-bout": [0, 1, 2],
    sparring: [0, 1, 2, 3],
    dojo: [0, 1, 2, 3],
    "balance-rehearsal": [0, 1, 2, 3],
    "rehearsing-reactions": [0, 1, 2, 3],
    cafe: [0, 1, 2, 3],
    office: [1, 2, 3],
    "morning-routine": [0, 1, 2, 3],
    "smoking-break": [0, 1, 2, 3],
    tourists: [1, 3],
    picnic: [0, 1, 2, 3],
    fright: [0, 1, 2, 3],
    charades: [0, 1, 2, 3],
    "walking-with-cane": [1, 2],
    "walking-with-walker": [1, 2],
    "walking-with-crutch": [1, 2],
    "supported-chair-to-bed": [0, 1, 2],
    "mop-the-floor": [0, 1, 2, 3],
    "left-luggage": [0, 1, 2, 3],
    "dressing-room": [0, 1, 2, 3],
    "stairs-and-ladder": [0, 1, 2, 3],
    "talking-hands": [0, 1, 2, 3],
    "powder-room": [0, 1, 2, 3],
    snapshot: [0, 1, 2, 3],
    "park-rest": [0, 1, 2, 3],
    "schoolyard-games": [0, 1, 2, 3],
    toasts: [0, 1, 2, 3],
    "wine-toast": [0, 1, 2, 3],
    "arm-wrestle": [1, 3],
    "street-corner": [0, 1, 2, 3],
    "sneaking-in": [1, 3],
    parade: [0, 1, 2, 3],
    "walk-and-talk": [0, 1, 2, 3],
    "change-of-mind": [0, 1, 2, 3],
    "snap-and-flinch": [0, 1, 2, 3],
    "night-out": [0, 1, 2, 3],
    "gym-floor": [0, 1, 2, 3],
    "yoga-class": [0, 1, 2, 3],
    "core-class": [0, 1, 2, 3],
    "stretching-circle": [0, 1, 2, 3],
    "boxing-class": [0, 1, 2, 3],
    "hands-down-and-up": [0, 1, 2, 3],
    "stuck-sled": [1, 3],
    "trailing-sled": [1, 3],
    "letting-go": [0, 1, 2, 3],
    "balance-impulse": [0, 1, 2, 3],
    "low-table-scramble": [1, 2, 3],
    "typing-at-the-counter": [0, 1, 2, 3],
    "changing-a-mug-grip": [0, 1, 2, 3],
    "entry-gate": [0, 1, 2, 3],
    "drop-test": [0, 1, 2, 3],
    "sorting-recycling": [0, 1, 2, 3],
    "upper-explanation": [0, 1, 2, 3],
    "upper-bench-break": [0, 1, 2, 3],
    "upper-hat": [0, 1, 2, 3],
    "upper-hammer": [0, 1, 2, 3],
    "dumbbell-corner": [0, 1, 2, 3],
    "barbell-platform": [0, 1, 2, 3],
    "leg-day": [0, 1, 2, 3],
    "push-up-ladder": [0, 1, 2, 3],
    "mat-work": [0, 1, 2, 3],
    "bar-work": [0, 1, 2, 3],
    "cardio-corner": [0, 1, 2, 3],
    "sled-and-carry": [1, 3],
    "farmers-carry": [0, 1, 2, 3],
    "cool-down": [0, 1, 2, 3],
    "tennis-rally": [0, 1, 2, 3],
    volleyball: [0, 1, 2, 3],
    penalty: [0, 1, 2, 3],
    golf: [1, 2, 3],
    "gymnastics-hall": [0, 1, 2, 3],
    "high-jump": [0, 1, 2, 3],
    relay: [0, 1, 2, 3],
    "throwing-circle": [1, 2, 3],
    "five-a-side": [0, 1, 2, 3],
    "shoot-around": [0, 1, 2, 3],
    "vault-hall": [0, 1, 2, 3],
    "swim-strokes": [0, 1, 2, 3],
    "longsword-duel": [0, 1, 2, 3],
    standoff: [0, 1, 2, 3],
    "firing-range": [0, 1, 2, 3],
    "sword-drill": [0, 1, 2, 3],
    "knife-drill": [0, 1, 2, 3],
    "range-counter": [0, 1, 2, 3],
    "reload-drill": [0, 1, 2, 3],
    "shoulder-greeting": [0, 1, 2, 3],
    "partner-dance": [0, 1, 2, 3],
    "judo-randori": [0, 1, 2, 3],
    "wrestling-reset": [0, 1, 2],
    rescue: [0, 1, 2, 3],
    "ride-out": [0, 1, 2, 3],
    "cavalry-charge": [1, 3],
    "into-a-car": [0, 1, 2, 3],
    "kitchen-and-yard": [0, 1, 2, 3],
    "wheel-service": [1, 3],
    "collect-and-shoot": [0, 1, 2, 3],
    "waiting-room": [0, 1, 2, 3],
    "floor-circuit": [0, 1, 2, 3],
    "tray-service": [0, 1, 2, 3],
    "waiting-at-a-desk": [0, 1, 2, 3],
    "stage-exit": [0, 1, 2, 3],
    "entity-trouser-bend": [0],
    "entity-trouser-lift": [0],
    "entity-cloth-capsule": [0],
    "entity-ocean": [0],
    "entity-water-spray": [0],
    "entity-sailing-steady": [0],
    "entity-sailing-tack": [0],
    "entity-sailing-wake": [0],
    "entity-ox-cart": [0],
    "entity-horse-cart": [0],
    "entity-aircraft-climb": [0],
    "entity-aircraft-bank": [0],
    "entity-helicopter-autorotation": [0],
    "entity-bird-flight": [0],
    "entity-bird-wing-binding": [0],
    "entity-bird-walk": [0],
    "entity-fish-tail": [0],
    "entity-snake-serpentine": [0],
    "entity-flock": [0],
    "entity-guided-flock": [0],
    "entity-fish-school": [0],
    "entity-insect-swarm": [0],
    "entity-insect-wings": [0],
    "entity-flower-wind": [0],
    "entity-shrub-wind": [0],
    "entity-hinge": [0],
    "entity-mechanism": [0],
    "entity-rolling-ball": [0],
    "entity-sliding-puck": [0],
    "entity-spinning-disc": [0],
    "entity-flutter": [0],
    "entity-wind-flutter": [0],
    "entity-tram": [0],
    "entity-train": [0],
    "entity-traffic": [0],
    "entity-vehicle-drift": [0],
    "entity-vehicle-skid": [0],
    "entity-vehicle-handbrake": [0],
    "entity-spacecraft-slew": [0],
    "entity-spacecraft-orbit": [0],
    "entity-spacecraft-orbit-state": [0],
    "entity-spacecraft-launch": [0],
    "entity-spacecraft-land": [0],
    "entity-spacecraft-dock": [0],
    "entity-quadruped-pose": [0],
    "entity-quadruped-sit": [0],
    "entity-quadruped-stand": [0],
    "entity-quadruped-attend": [0],
    "entity-quadruped-shake": [0],
    "line-volley": [0, 1, 2, 3],
    mob: [0, 1, 2, 3],
    "street-carriage": [0, 1, 2, 3],
    "shot-in-square": [0, 1, 2, 3],
    "mounted-archery": [0, 1, 2],
    "cannon-crew": [0, 1, 2, 3],
    "saloon-gunfight": [0, 1, 2, 3],
    siege: [0, 1, 2, 3],
    chariot: [0, 1, 2, 3],
    "throwing-weapons": [0, 1, 2, 3],
    knights: [0, 1, 2, 3],
    "dog-and-ox": [1, 2, 3],
    "van-and-pickup": [1, 3],
    "shove-and-topple": [1, 3],
    swimming: [0, 1, 2, 3],
    diving: [0, 1, 2, 3],
    "lifts-and-carries": [0, 1, 2, 3],
    grappling: [1, 3],
    "tug-of-war": [1, 3],
    fingers: [1, 3],
    "cloth-and-rope": [1, 3],
  };

  /**
   * The checks that read one take.
   *
   * @param job The take's scene id and index.
   * @param checks The registry, `sceneChecks.CHECKS` by default.
   * @returns One check name per reader of this take.
   */
  export function readers(
    job: Pick<checkSceneTakes.ITakeJob, "id" | "index">,
    checks: readonly sceneChecks.ICheck[] = sceneChecks.CHECKS,
  ): string[] {
    return checks.flatMap(({ name, readers: registered }: sceneChecks.ICheck): string[] =>
      registered
        .filter((reader): boolean => reader.scene === job.id && reader.takes.includes(job.index))
        .map((): string => name));
  }

  /**
   * Every take of every played scene, with its readers.
   *
   * @param jobs The published takes, every take of `sceneChecks.PLAYED` by default.
   * @param checks The registry.
   * @returns Each take with the names of the checks that read it.
   */
  export function list(
    jobs: readonly checkSceneTakes.ITakeJob[] = checkSceneTakes.list(sceneChecks.PLAYED),
    checks: readonly sceneChecks.ICheck[] = sceneChecks.CHECKS,
  ): ITake[] {
    return jobs.map((job: checkSceneTakes.ITakeJob): ITake => ({ ...job, readers: readers(job, checks) }));
  }

  /**
   * Compare a registry and its ledger with the published takes.
   *
   * @param takes The published takes and their readers, as `list` gives them.
   * @param checks The registry the takes were read with.
   * @param ledger The unverified takes, `UNVERIFIED` by default.
   * @returns Every disagreement; all empty when the ledger matches exactly.
   */
  export function audit(
    takes: readonly ITake[],
    checks: readonly sceneChecks.ICheck[] = sceneChecks.CHECKS,
    ledger: Readonly<Record<string, readonly number[]>> = UNVERIFIED,
  ): IAudit {
    const published: Map<string, ITake> = new Map(takes.map((take: ITake): [string, ITake] => [key(take), take]));
    const listed: Set<string> = new Set(Object.entries(ledger).flatMap(
      ([id, indices]: [string, readonly number[]]): string[] => indices.map((index: number): string => key({ id, index })),
    ));
    return {
      unlisted: takes
        .filter((take: ITake): boolean => take.readers.length === 0 && !listed.has(key(take)))
        .map(key),
      stale: [...listed].filter((entry: string): boolean => (published.get(entry)?.readers.length ?? 1) !== 0),
      orphans: checks.flatMap(({ name, readers: registered }: sceneChecks.ICheck): string[] =>
        registered.flatMap((reader): string[] => reader.takes
          .filter((index: number): boolean => !published.has(key({ id: reader.scene, index })))
          .map((index: number): string => `${name}: ${key({ id: reader.scene, index })}`))),
    };
  }

  /** The `id:index` name of a take. */
  export function key(take: Pick<checkSceneTakes.ITakeJob, "id" | "index">): string {
    return `${take.id}:${take.index}`;
  }
}
