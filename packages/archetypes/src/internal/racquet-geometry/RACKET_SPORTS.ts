import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { noted } from "../authored-measures/noted";
import { RACKET_ITF_SOURCE } from "./RACKET_ITF_SOURCE";

type Dimension = AutoMovieArchetypeRacket.Dimension;

/** What the name of a sport says of its racket. */
interface ISport {
  readonly name: string;
  readonly build: AutoMovieArchetypeRacket.Build;

  /** How its head joins the handle, where it is not as its build has it. */
  readonly throat?: AutoMovieArchetypeRacket.Throat;

  /** The usual number of strings along and across the head. */
  readonly mains?: number;
  readonly crosses?: number;

  /** What the sport's rule bounds in more than one size at once. */
  readonly constraints?: readonly IAutoMovieModelConstraint<Dimension>[];
}

/** The racket of each sport. */
export const RACKET_SPORTS: Readonly<
  Record<AutoMovieArchetypeRacket.Kind, ISport>
> = {
  tennis: {
    name: "tennis racket",
    build: "strung",
    throat: "split",
    mains: 16,
    crosses: 19,
    constraints: [
      {
        terms: { headWidth: 1, rimWidth: -2 },
        maximum: 0.292,
        reason: noted(
          RACKET_ITF_SOURCE,
          "the hitting surface at most 29.2 cm wide",
        ),
      },
      {
        terms: { headLength: 1, rimWidth: -2 },
        maximum: 0.394,
        reason: noted(
          RACKET_ITF_SOURCE,
          "the hitting surface at most 39.4 cm long",
        ),
      },
    ],
  },
  badminton: {
    name: "badminton racket",
    build: "strung",
    mains: 22,
    crosses: 21,
  },
  squash: { name: "squash racket", build: "strung", mains: 14, crosses: 18 },
  tableTennis: { name: "table tennis bat", build: "blade" },
  padel: { name: "padel racket", build: "core" },
};
