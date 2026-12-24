import type { IAutoMovieMotionHumanCrabWalk } from "../human/templates/locomotion/IAutoMovieMotionHumanCrabWalk";

/**
 * Travel over the ground on the hands with the knees or feet.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartCrawl<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "crawl";

  /** Which way the body faces, how far it travels and the instants on the clock. */
  readonly props:
    | IAutoMovieMotionHumanPartCrawl.IFaceDown<Instant>
    | IAutoMovieMotionHumanPartCrawl.IFaceUp<Instant>;
}

/** Inputs of {@link IAutoMovieMotionHumanPartCrawl}. */
export namespace IAutoMovieMotionHumanPartCrawl {
  /** What both facings share. */
  export interface IWindow<Instant extends string = string> {
    /** Number of complete gait cycles. */
    count: number;

    /** Vertical clearance at each swing apex in metres. */
    lift: number;

    /** The body leaves its entry. */
    start: Instant;

    /** The body bears on its crawling limbs and starts to travel. */
    settled?: Instant;

    /** The last limb has landed. */
    end: Instant;

    /** Rear bearing limbs during the gait: knees or feet. */
    rear: "knee" | "foot";

    /** Limb swing pairing: diagonal opposites or front/rear pairs. */
    pairing: "diagonal" | "paired";

    /**
     * Stand up from `end` to the action's end. The body stays on its crawling
     * limbs when absent.
     */
    exit?: "standing";
  }

  /** A crawl along the entry heading, counted in cycles. */
  export interface IFaceDown<
    Instant extends string = string,
  > extends IWindow<Instant> {
    /** Forward travel per full cycle in metres. */
    stride: number;

    /** The chest faces the ground. */
    chest?: "down";
  }

  /** A crawl on the hands and feet to a displacement. */
  export interface IFaceUp<Instant extends string = string>
    extends IWindow<Instant>, IAutoMovieMotionHumanCrabWalk.IParams {
    /** The chest faces away from the ground. */
    chest: "up";
  }
}
