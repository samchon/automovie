import {
  AutoMovieEngineEntity,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGroundImprint,
  AutoMovieEnginePlanarGeometry,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionLegged,
  IAutoMovieMotionLeggedMoved,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieMotionLegged } from "../../legged/AutoMovieMotionLegged";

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
  let previous: number = -1;
  let reader: IAutoMovieEntity.IPrepared<Link, string> | undefined;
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
      return refuse(
        `${axis}.stance`,
        index,
        "Give distinct stances in index order with touchdown inside the movement.",
      );
    previous = index;
    if (yielding && load > 0) {
      if (time !== stance.start) {
        reader ??= AutoMovieEngineEntity.prepare(plan.entity);
        posed = reader.pose(plan.pose(stance.start));
        time = stance.start;
      }
      const sole: IAutoMovieVector3 =
        posed!.effectors[stance.effector]!.position;
      const height: number =
        ground.sample?.(sole.x, sole.z).height ?? ground.height(sole.x, sole.z);
      const gap: number = sole.y - height;
      if (!(Math.abs(gap) <= AutoMovieEngineFilmTolerance.RIGID))
        return refuse(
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
        return refuse(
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

function refuse(
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<"contact"> {
  return { success: false, type: "contact", axis, value, feasible: null, fix };
}
