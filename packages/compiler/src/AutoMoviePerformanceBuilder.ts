import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieModelSite,
  IAutoMovieMotionGazeAlternation,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionSpawn,
  IAutoMovieMotionSpeechTrack,
  IAutoMoviePropRef,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCompiler } from "./AutoMovieCompiler";
import type { AutoMovieCompilerMotion } from "./AutoMovieCompilerMotion";

/**
 * Stage a performance step by step and read it back as one declaration.
 *
 * Every node takes the builder's location. A place is a point on the stage and a
 * heading, or something to face. `build` returns the same declaration that one
 * would write by hand, and staging more changes no declaration built before.
 *
 * @example
 *   const stage = new AutoMoviePerformanceBuilder({ id: "coffee", location });
 *   const mug = stage.prop("mug", AutoMovieArchetypeMug.create(dimensions), { at: { x: 0, y: 0.75, z: 0.5 } });
 *   stage.actor("ana", ana, {
 *     seed: "coffee",
 *     facing: "mug",
 *     actions: AutoMovieMotionHumanChain.subject("ana", location).play(pickUp({ prop: mug, ...grip })).actions,
 *   });
 *   using compiler = new AutoMovieCompiler();
 *   const film = stage.compile(compiler);
 */
export class AutoMoviePerformanceBuilder {
  private stage: IAutoMovieMotionPerformance["environment"];
  private readonly placed: IPlaced<IAutoMovieMotionPerformance.IProp>[] = [];
  private readonly cast: IPlaced<IAutoMovieMotionPerformance.IPerformer>[] = [];
  private readonly lines: IAutoMovieMotionSpeechTrack[] = [];
  private readonly gazes: IAutoMovieMotionGazeAlternation[] = [];

  /** @param props The performance's name, its location and what belongs to no one on the stage. */
  public constructor(
    private readonly props: AutoMoviePerformanceBuilder.IProps,
  ) {}

  /** Set the place around the stage. Without it nothing stands there but the props. */
  public environment(
    environment: NonNullable<IAutoMovieMotionPerformance["environment"]>,
  ): void {
    this.stage = environment;
  }

  /**
   * Place a prop.
   *
   * @param id Its name, unique among props and performers.
   * @param subject The model it shows.
   * @param props Where it stands and how it is held, worn or driven.
   * @returns Its id, which remembers the sites its model declares.
   */
  public prop<const Site extends string = string>(
    id: string,
    subject: AutoMoviePerformanceBuilder.ISubject<Site>,
    props: AutoMoviePerformanceBuilder.IPropPlacement = {},
  ): IAutoMoviePropRef<Site> {
    const { at, yaw, facing, points = {}, ...rest } = props;
    const place: AutoMoviePerformanceBuilder.IPlace = { at, yaw, facing };
    this.placed.push({
      id,
      place,
      bind: (frame) => ({
        ...rest,
        points,
        id,
        location: this.props.location,
        subject,
        frame,
      }),
    });
    return id as IAutoMoviePropRef<Site>;
  }

  /**
   * Bring a performer on.
   *
   * @param id Their name, unique among props and performers.
   * @param subject Their body.
   * @param props Where they enter and what they do.
   */
  public actor(
    id: string,
    subject: IAutoMovieMotionSpawn["subject"],
    props: AutoMoviePerformanceBuilder.IActorPlacement = {},
  ): void {
    const { at, yaw, facing, actions = [], ...rest } = props;
    const place: AutoMoviePerformanceBuilder.IPlace = { at, yaw, facing };
    this.cast.push({
      id,
      place,
      bind: (frame) => ({
        ...rest,
        actions,
        id,
        location: this.props.location,
        source: { type: "spawn", subject, frame },
      }),
    });
  }

  /** Give a performer a line. */
  public speech(line: IAutoMovieMotionSpeechTrack): void {
    this.lines.push(line);
  }

  /** Let a performer's gaze alternate between targets. */
  public gaze(alternation: IAutoMovieMotionGazeAlternation): void {
    this.gazes.push(alternation);
  }

  /**
   * The declaration of everything staged so far.
   *
   * @throws {Error} When something faces a name that is not on the stage, or its
   *   own place.
   */
  public build(): IAutoMovieMotionPerformance {
    const nodes: readonly IPlaced<unknown>[] = [...this.placed, ...this.cast];
    const places: ReadonlyMap<string, IAutoMovieVector3> = new Map(
      nodes.map(({ id, place }) => [id, place.at ?? ORIGIN]),
    );
    const bind = <T>({ id, place, bind: node }: IPlaced<T>): T => node(
      frameOf(id, place, places),
    );
    return {
      ...this.props,
      type: "performance",
      ...(this.stage === undefined ? {} : { environment: this.stage }),
      performers: this.cast.map(bind),
      props: this.placed.map(bind),
      ...(this.lines.length === 0 ? {} : { speech: [...this.lines] }),
      ...(this.gazes.length === 0 ? {} : { gazes: [...this.gazes] }),
    };
  }

  /** Prepare the staged performance for reading, as `compiler.motion.author.prepare` does. */
  public compile(
    compiler: AutoMovieCompiler,
    request?: Parameters<AutoMovieCompilerMotion["author"]["prepare"]>[1],
  ): ReturnType<AutoMovieCompilerMotion["author"]["prepare"]> {
    return compiler.motion.author.prepare(this.build(), request);
  }
}

export declare namespace AutoMoviePerformanceBuilder {
  /** What belongs to no single prop or performer. */
  export interface IProps extends Omit<
    IAutoMovieMotionPerformance,
    "type" | "environment" | "performers" | "props" | "speech" | "gazes"
  > {}

  /** A model whose declared sites the prop's reference remembers. */
  export type ISubject<Site extends string> =
    & NonNullable<IAutoMovieMotionPerformance.IProp["subject"]>
    & { readonly sites?: readonly Pick<IAutoMovieModelSite<Site>, "id">[] };

  /** A point on the stage and which way to look from it. */
  export interface IPlace {
    /** World metres. The middle of the stage floor when absent. */
    readonly at?: IAutoMovieVector3;

    /** Heading about the vertical in degrees, 90 toward +X. Toward +Z when absent. */
    readonly yaw?: number;

    /** Turn toward a prop or a performer by name, or toward a point, instead of `yaw`. */
    readonly facing?: string | IAutoMovieVector3;
  }

  /** Where a prop stands, and everything else its declaration states. */
  export interface IPropPlacement
    extends
      IPlace,
      Omit<IAutoMovieMotionPerformance.IProp, "id" | "location" | "subject" | "frame" | "points">,
      Partial<Pick<IAutoMovieMotionPerformance.IProp, "points">> {}

  /** Where a performer enters, and everything else their declaration states. */
  export interface IActorPlacement
    extends
      IPlace,
      Omit<IAutoMovieMotionPerformance.IPerformer, "id" | "location" | "source" | "actions"> {
    /** What they do, in order. They hold their entry pose when absent. */
    readonly actions?: IAutoMovieMotionPerformance.IPerformer["actions"];
  }
}

interface IPlaced<T> {
  readonly id: string;
  readonly place: AutoMoviePerformanceBuilder.IPlace;
  readonly bind: (frame: IAutoMovieRigidTransform) => T;
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function frameOf(
  id: string,
  { at = ORIGIN, yaw = 0, facing }: AutoMoviePerformanceBuilder.IPlace,
  places: ReadonlyMap<string, IAutoMovieVector3>,
): IAutoMovieRigidTransform {
  const target: IAutoMovieVector3 | undefined = typeof facing === "string"
    ? places.get(facing)
    : facing;
  if (facing !== undefined && target === undefined)
    throw new Error(`"${id}" faces "${String(facing)}", which is not on the stage.`);
  if (target !== undefined && target.x === at.x && target.z === at.z)
    throw new Error(`"${id}" faces its own place.`);
  const heading: number = target === undefined
    ? yaw
    : Math.atan2(target.x - at.x, target.z - at.z) * (180 / Math.PI);
  return {
    position: at,
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      heading,
    ),
  };
}
