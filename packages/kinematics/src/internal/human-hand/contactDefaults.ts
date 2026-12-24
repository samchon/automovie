import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/**
 * The contact limits that the finger laws of an action work to.
 *
 * Garment fasteners need a millimetre. A finger laid on a target meets it as
 * closely as the film shows, unless the action states its own distance.
 */
export function contactDefaults(
  parts: readonly IHumanAction.Part[],
  stated: readonly Pick<Default, "key">[],
): readonly Default[] {
  const point = (value: number, formula: string): Default => ({
    key: "contact.point",
    value,
    unit: "m",
    overridden: false,
    source: { type: "derived", formula, from: [] },
  });
  if (
    parts.some((part) => part.type === "handFasten" || part.type === "handSeparatingZip")
  ) return [
    point(0.001, "One millimetre endpoint limit from prepareLimbFit"),
    {
      key: "contact.turn", value: Rom.ROM_TOLERANCE, unit: "degrees", overridden: false,
      source: { type: "derived", formula: "Angular resolution of the clinical joint solver", from: [] },
    },
  ];
  const touches: boolean = parts.some((part) => part.type === "handSequence" &&
    part.props.keys.some(({ digits }) => digits.some(({ type }) => type === "contact")));
  const own: boolean = [...stated, ...parts.flatMap((part) => part.type === "add" ? (part.defaults ?? []) : [])]
    .some(({ key }) => key === "contact.point");
  return touches && !own
    ? [
        point(
          Film.FILM_SITE,
          "Least distance between a hand and its target that the film shows",
        ),
      ]
    : [];
}

type Default = Reader.IAction["defaults"][number];
