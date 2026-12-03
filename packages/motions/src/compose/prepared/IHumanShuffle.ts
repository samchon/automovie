import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Fighting-stance steps as their choices and seconds, before their feet are
 * placed.
 */
export interface IHumanShuffle {
  /* Where the feet stand as the action is entered. */
  entry: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

  /* The heading the action is entered with, degrees. */
  yaw: number;

  /* How many steps. */
  count: number;

  /* Each step's travel, horizontal metres. */
  travel: IAutoMovieVector3;

  /* Each step's turn, degrees. */
  turn: number;

  /* Whether the last step changes lead. */
  swap: boolean;

  /* The foot that turns in place; none when absent. */
  pivot?: AutoMovieHumanSide;

  /* The foot another part moves; none when absent. */
  free?: AutoMovieHumanSide;

  /* The foot the entry leaves in the air; none when absent. */
  airborne?: AutoMovieHumanSide;

  /* Whether the airborne foot's other foot bears the body. */
  bearing: boolean;

  /* The foot that moves first. */
  first: AutoMovieHumanSide;

  /* Whether the trailing foot slides along the floor. */
  drag: boolean;

  /* How far a stepping foot clears the floor, metres. */
  clearance: number;

  /* The second the first foot lifts. */
  lift: number;

  /* The second it lands. */
  land: number;

  /* The trailing foot's window in the first step; it stays when absent. */
  trail?: IHumanShuffle.ISpan;

  /* One step's length, seconds. */
  span: number;

  /* The motion's end, seconds. */
  end: number;
}

export namespace IHumanShuffle {
  /** One foot's swing windows in step order. */
  export interface IFootWindows {
    side: AutoMovieHumanSide;
    windows: readonly ISpan[];
  }

  /* A foot's window in a step. */
  export interface ISpan {
    /* The second it leaves. */
    start: number;

    /* The second it stands again. */
    end: number;
  }
}
