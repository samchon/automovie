import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanEdgeRescue,
} from "@automovie/interface";
import { planEdgeRescue } from "../../edge-rescue/planEdgeRescue";

/*
 * The cliffhanger rescue at a ledge: the `edgeRescue` law each role performs
 * (`planEdgeRescue`), and the mutual record that casts the rescuer and the
 * faller with one scene. Register `HumanEdgeRescue.edgeRescue` and compose
 * `HumanEdgeRescue.rescue` to use it.
 */
/**
 * One role of an edge rescue. It cancels no other action and leaves no
 * channel to overlays.
 */
export const humanEdgeRescueEdgeRescue: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanEdgeRescue.IParams> =
  {
    name: "edgeRescue",
    interrupts: {},
    yields: [],
    plan: planEdgeRescue,
  };
