import type { AutoMovieMotionHumanActionKey } from "@automovie/interface";

/*
 * Stop, drop and roll (`IAutoMovieMotionHumanFirefight.IStopDropRoll`): the
 * NFPA's steps to safety for burning clothes (NFPA, Steps to Safety,
 * https://www.saskatoon.ca/sites/default/files/STEPSTOSAFETY__1-pager_FIRES.pdf):
 * stop, drop gently, cover the face with the hands, and roll back and forth.
 *
 * The drop is the protective forward collapse (`collapse`) into the prone lie,
 * the hands brought over the face as the body goes down. The rolls then turn
 * the lying body about its long axis, a half turn onto one side and back,
 * alternating sides, each on a half sine. The body is a lying cross-section
 * half as deep as the chest and as wide as the shoulders: its long axis rides
 * at the height that cross-section rests at when turned, and travels sideways
 * by the arc it rolls, so the body rolls on the floor rather than about a fixed
 * line. The hands stay on the face, carried by the head, throughout.
 */
/**
 * The action's name.
 */
export const STOP_DROP_ROLL_ACTION_NAME: AutoMovieMotionHumanActionKey = "stopDropRoll";
