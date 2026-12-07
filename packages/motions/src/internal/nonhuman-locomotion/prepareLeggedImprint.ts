import {
  AutoMovieEngineEntity,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGroundImprint,
  AutoMovieEnginePlanarGeometry,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedMoved,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionLegged } from "../../legged/AutoMovieMotionLegged";
import { refuseImprintContact } from "../nonhuman-transport/imprint-refusal/refuseImprintContact";

/** Bind each selected imprint to its displayed footfall. */
export function prepareLeggedImprint<
  Gait extends string,
  Effector extends string,
  Link extends string,
>(
  props: AutoMovieMotionLegged.IImprint<Gait, Effector, Link>,
): ReturnType<typeof AutoMovieEngineGroundImprint.prepare> {
  const { movement, ground, material }: AutoMovieMotionLegged.IImprint<
    Gait,
    Effector,
    Link
  > = props;
  const { plan, footfalls }: IAutoMovieMotionLeggedMoved<Gait, Effector, Link> =
    movement;
  const contacts: AutoMovieEngineGroundImprint.IContact[] = [];
  const yielding: boolean = material.compliance > 0 && material.depth > 0;
  const reader: IAutoMovieEntity.IPrepared<Link, string> | undefined =
    yielding &&
    props.contacts.some(
      ({ load }: AutoMovieMotionLegged.IImprintContact): boolean => load > 0,
    )
      ? AutoMovieEngineEntity.prepare(plan.entity)
      : undefined;
  let previous: number = -1;
  let posed: IAutoMovieEntity.IPosed<Link, string> | undefined;
  let time: number | undefined;
  for (const { stance: index, load, outline } of props.contacts) {
    const axis: string = `contacts[${contacts.length}]`;
    const stance: IAutoMovieMotionLegged.IStance<Effector> | undefined =
      footfalls.stances[index];
    if (
      stance === undefined ||
      index <= previous ||
      stance.start < plan.start ||
      stance.start >= plan.end
    )
      return refuseImprintContact(
        `${axis}.stance`,
        index,
        "Give distinct stances in index order with touchdown inside the movement.",
      );
    previous = index;
    if (reader !== undefined && load > 0) {
      if (time !== stance.start) {
        posed = reader.pose(plan.pose(stance.start));
        time = stance.start;
      }
      const sole: IAutoMovieVector3 =
        posed!.effectors[stance.effector]!.position;
      const height: number =
        ground.sample?.(sole.x, sole.z).height ?? ground.height(sole.x, sole.z);
      const gap: number = sole.y - height;
      if (Math.abs(gap) > AutoMovieEngineFilmTolerance.RIGID)
        return refuseImprintContact(
          `${axis}.ground`,
          gap,
          "Use the movement's original ground.",
        );
      if (
        !AutoMovieEnginePlanarGeometry.pointInPolygon(
          { x: sole.x, y: sole.z },
          outline.map(
            (point: IAutoMovieVector3): IAutoMoviePlanarPoint => ({
              x: point.x,
              y: point.z,
            }),
          ),
        )
      )
        return refuseImprintContact(
          `${axis}.outline`,
          index,
          "Enclose the displayed sole's contact point at touchdown.",
        );
    }
    contacts.push({
      start: stance.start,
      end: Math.min(stance.end, plan.end),
      load,
      outline: () => outline,
    });
  }
  return AutoMovieEngineGroundImprint.prepare({ ground, material, contacts });
}
