import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { type ICrutchContacts } from "./crutchSitPath";

/*
 * What the crutch sit's two orders share: the sides, the crutches and their
 * staged frames, the hand goal that holds a crutch on a frame, the writing of
 * the arms and the injured leg over the body's posture, and the order's result
 * the law trajectories.
 */
/**
 * The crutch sit's shared reads.
 */
export interface ICrutchSitKitKit {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The posture the act starts from.
   */
  entry: IAutoMovieMotionHumanPosture;

  /**
   * The injured side, whose leg is held off the floor and whose hand holds
   * both crutches seated.
   */
  injured: AutoMovieHumanSide;

  /**
   * The sound side.
   */
  sound: AutoMovieHumanSide;

  /**
   * Each side's crutch.
   */
  crutch: Record<AutoMovieHumanSide, ICrutchContacts>;

  /**
   * A side's crutch subject.
   */
  subject: (side: AutoMovieHumanSide) => string;

  /**
   * A side's crutch contacts.
   */
  affordances: (side: AutoMovieHumanSide) => readonly IAutoMovieAffordance[];

  /**
   * A side's crutch's world frame at the act's start.
   */
  start: (side: AutoMovieHumanSide) => IAutoMovieRigidTransform;

  /**
   * The goal of a hand that holds a crutch, by its offset, on a world frame.
   */
  goal: (
    hand: AutoMovieHumanSide,
  ) => (
    held: IAutoMovieMotionHumanHeld.IHeld,
  ) => (frame: IAutoMovieRigidTransform) => IAutoMovieHumanLimbGoal;

  /**
   * The posture with both arms' goals and the injured leg's angles written
   * over it.
   */
  write: (
    posture: IAutoMovieMotionHumanPosture,
    arms: Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>,
    leg: IAutoMovieHumanLimbReference,
  ) => IAutoMovieMotionHumanPosture;

  /**
   * An event's second in a plan, its end when the plan has none.
   */
  at: (plan: IAutoMovieMotionHumanActionPlan, name: string) => number;
}
