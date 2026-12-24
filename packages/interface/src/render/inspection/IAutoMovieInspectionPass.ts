/**
 * One way to draw a scene's surfaces, as data: its id, what a person reads of
 * it and the settings it takes.
 *
 * `render` describes its own passes, and a subject the ones it adds for its
 * scene. A request, a record and an interface read these descriptions, so none
 * of them holds a list of passes of its own.
 */
export interface IAutoMovieInspectionPass {
  /**
   * Name of the pass in requests, records and file names, and the key its
   * settings have in a request.
   */
  readonly id: string;

  /** Name of the pass for a person. */
  readonly label: string;

  /** What the picture shows, in one sentence. */
  readonly description: string;

  /**
   * Whether the pass draws the colours a request assigns to objects. A pass
   * whose colours encode a quantity does not.
   */
  readonly colors: boolean;

  /**
   * Whether the picture is transparent where the pass draws nothing, over any
   * background, so a written picture keeps its alpha; opaque when absent.
   */
  readonly transparent?: boolean;

  /**
   * Whether the pass can draw keypoints that a request binds to skins; not when
   * absent.
   */
  readonly binds?: boolean;

  /** The settings the pass takes, in the order a request writes them. */
  readonly parameters: readonly IAutoMovieInspectionPass.IParameter[];
}

/** The settings of a pass. */
export namespace IAutoMovieInspectionPass {
  /** One setting of a pass. */
  export type IParameter = INumber | IChoice | ISwitch;

  /** The value of each setting by its id. */
  export type IValues = Readonly<Record<string, number | string | boolean>>;

  /** What every setting says of itself. */
  export interface INamed {
    /** Name of the setting, unique in its pass. */
    readonly id: string;

    /** Name of the setting for a person. */
    readonly label: string;

    /** The choice that must stand for the pass to read this setting; always read when absent. */
    readonly when?: ICondition;
  }

  /** Values of another setting under which one is read. */
  export interface ICondition {
    /** Id of the other setting. */
    readonly parameter: string;

    /** Its values under which this setting is read. */
    readonly values: readonly (number | string | boolean)[];
  }

  /** A quantity. */
  export interface INumber extends INamed {
    /** Discriminates a quantity. */
    readonly type: "number";

    /** Unit of the value, such as `m` or `m/s`; empty for a plain number. */
    readonly unit: string;

    /** Smallest value taken; unlimited when absent. */
    readonly minimum?: number;

    /** Largest value taken; unlimited when absent. */
    readonly maximum?: number;

    /** Value when a request states none. */
    readonly default: number;
  }

  /** One of several named values. */
  export interface IChoice extends INamed {
    /** Discriminates a choice. */
    readonly type: "choice";

    /** The values to choose from, in the order they are offered. */
    readonly choices: readonly IOption[];

    /** Id of the value when a request states none. */
    readonly default: string;

    /**
     * Whether a subject may add values of its own. A request can then name one
     * before its subject is known, and is refused with the subject that lacks
     * it. The values are fixed when absent.
     */
    readonly extensible?: boolean;
  }

  /** One value to choose. */
  export interface IOption {
    /** Name of the value in a request. */
    readonly id: string;

    /** Name of the value for a person. */
    readonly label: string;
  }

  /** Something that is on or off. */
  export interface ISwitch extends INamed {
    /** Discriminates a switch. */
    readonly type: "switch";

    /** Whether it is on when a request states nothing. */
    readonly default: boolean;
  }
}
