import type {
  IAutoMovieHumanBranchEvent,
  IAutoMovieHumanBranchSplit,
  IAutoMovieHumanHandForm,
} from "@automovie/interface";

import { humanHandForm } from "../hand-form/humanHandForm";
import { HUMAN_HAND_VECTOR_TWO_PI } from "../hand-vector/HUMAN_HAND_VECTOR_TWO_PI";

/** Both hands' events: the form's for the left, reflected for the right. */
export function humanHandEvents(
  form: IAutoMovieHumanHandForm = humanHandForm(),
): IAutoMovieHumanBranchEvent[] {
  return form.events.flatMap(
    (e: IAutoMovieHumanHandForm.IEvent): IAutoMovieHumanBranchEvent[] => [
      {
        parent: e.parent.replace("{side}", "left"),
        direction: "down",
        web: true,
        splits: e.splits.map(
          (
            s: IAutoMovieHumanHandForm.ISplit,
          ): IAutoMovieHumanBranchSplit => ({
            child: s.child.replace("{side}", "left"),
            arcs: s.arcs.map((a: [number, number]): [number, number] => [
              a[0],
              a[1],
            ]),
          }),
        ),
      },
      {
        parent: e.parent.replace("{side}", "right"),
        direction: "down",
        web: true,
        splits: [...e.splits].reverse().map(
          (
            s: IAutoMovieHumanHandForm.ISplit,
          ): IAutoMovieHumanBranchSplit => ({
            child: s.child.replace("{side}", "right"),
            arcs: [...s.arcs]
              .reverse()
              .map((a: [number, number]): [number, number] => [
                HUMAN_HAND_VECTOR_TWO_PI - a[1],
                HUMAN_HAND_VECTOR_TWO_PI - a[0],
              ]),
          }),
        ),
      },
    ],
  );
}
