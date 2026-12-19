import type {
  IAutoMovieAffordance,
  IAutoMovieEnvironmentLiftCar,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieOperationState,
  IAutoMovieRigidTransform,
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
} from "@automovie/interface";

import { inverse } from "../../rigid-transforms/rigidTransform/inverse";
import { compose } from "../../rigid-transforms/transform/compose";
import { identity } from "../../rigid-transforms/transform/identity";
import { of } from "../../rigid-transforms/transform/of";
import { identity as unturned } from "../../rotation/quaternion/identity";
import { unionSubjectBoxes } from "../../shot-framing/unionSubjectBoxes";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentModel } from "../IEnvironmentModel";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import type { IBuildingDivision } from "../buildings/IBuildingDivision";
import type { IBuildingLeaf } from "../buildings/IBuildingLeaf";
import { divideBuildingModel } from "../buildings/divideBuildingModel";
import { poseBuildingLeaves } from "../buildings/poseBuildingLeaves";
import { seatBuildingLeaf } from "../buildings/seatBuildingLeaf";
import type { ILiftCar } from "./ILiftCar";
import { boxLiftParts } from "./boxLiftParts";

/**
 * Read a lift's car in the frame of its sill, divided into the cab and what its
 * doors move.
 *
 * @param source The car.
 * @param context Reads the model and takes the findings.
 */
export function readLiftCar(
  source: IAutoMovieEnvironmentLiftCar,
  { model: read, report }: IEnvironmentDraftContext,
): ILiftCar | null {
  const modeled: IEnvironmentModel | null = read(source.model, "car.model");
  if (modeled === null) return null;
  const affordances: readonly IAutoMovieAffordance[] =
    modeled.model.affordances ?? [];
  const entrance: IAutoMovieAffordance | undefined = affordances.find(
    ({ id, kind }): boolean => id === source.entrance && kind === "aperture",
  );
  if (entrance === undefined) {
    report({
      kind: "affordance",
      axis: "car.entrance",
      value: source.entrance,
      reason: `the car has no aperture "${source.entrance}"`,
      fix: "name the aperture in its doorway",
      feasible: {
        kind: "alternatives",
        values: affordances
          .filter(({ kind }): boolean => kind === "aperture")
          .map(({ id }): string => id),
      },
    });
    return null;
  }
  let sized: boolean = true;
  for (const name of ["width", "height"] as const)
    if (
      !admitEnvironmentNumber(
        `car.entrance.${name}`,
        entrance[name] as number,
        { minimum: 0, maximum: null, unit: "m", open: "minimum" },
        report,
      )
    )
      sized = false;
  if (!sized) return null;
  const model: IAutoMovieModel = rebase(modeled.model, entrance.frame);
  const division: IBuildingDivision | null = divideBuildingModel(
    model,
    source.joints ?? [],
    "car",
    report,
  );
  if (division === null) return null;
  const { fixed, members, ranges, stand } = division;
  const leaves: IBuildingLeaf[] = members.map(
    (member): IBuildingLeaf =>
      seatBuildingLeaf(member, ranges.get(member.joint.id)!, member.bounds),
  );
  const states: Record<"closed" | "open", IAutoMovieOperationState> = {
    closed: stand("closed", (): number => 0),
    open: stand("open", (id): number => {
      const { minimum, maximum } = ranges.get(id)!;
      return maximum > 0 ? maximum : minimum;
    }),
  };
  const box: IAutoMovieSubjectBox | null = unionSubjectBoxes(
    boxLiftParts(fixed, leaves, [states.closed, states.open]),
  );
  if (box === null || fixed.parts.length === 0) {
    report({
      kind: "parameter",
      axis: "car.model",
      value: modeled.model.id,
      reason: "the car has no measured part that its doors leave in place",
      fix: "give it a cab or a proxy",
    });
    return null;
  }
  return {
    fixed,
    leaves,
    clear: {
      center: 0,
      foot: 0,
      width: entrance.width!,
      height: entrance.height!,
    },
    states,
    box,
    sites: (state): ReadonlyMap<string, IAutoMovieTransform> =>
      pose(model.affordances!, leaves, states[state]),
  };
}

/** The same model with a frame of its own as its origin. */
function rebase(
  model: IAutoMovieModel,
  { translation, rotation }: IAutoMovieTransform,
): IAutoMovieModel {
  const back: IAutoMovieRigidTransform = inverse({
    position: translation,
    rotation,
  });
  const frame: IAutoMovieTransform = of(back.position, back.rotation);
  return {
    ...model,
    parts: model.parts.map(
      (part): IAutoMovieModelPart => ({
        ...part,
        transform: compose(frame, part.transform ?? identity()),
      }),
    ),
    affordances: (model.affordances ?? []).map(
      (affordance): IAutoMovieAffordance => ({
        ...affordance,
        frame: compose(frame, affordance.frame),
      }),
    ),
  };
}

/** Where each joint and site of a car lies with its doors in a state. */
function pose(
  affordances: readonly IAutoMovieAffordance[],
  leaves: readonly IBuildingLeaf[],
  { panels }: IAutoMovieOperationState,
): ReadonlyMap<string, IAutoMovieTransform> {
  const frames: ReadonlyMap<string, IAutoMovieTransform> = poseBuildingLeaves(
    leaves,
    panels,
  );
  return new Map(
    affordances.map(({ id, frame }): [string, IAutoMovieTransform] => {
      const leaf: IBuildingLeaf | undefined = leaves.find(
        ({ joint, model }): boolean =>
          joint === id ||
          (model.affordances ?? []).some((own): boolean => own.id === id),
      );
      if (leaf === undefined) return [id, frame];
      const { x, y, z } = leaf.origin;
      return [
        id,
        compose(
          frames.get(leaf.joint)!,
          compose(of({ x: -x, y: -y, z: -z }, unturned()), frame),
        ),
      ];
    }),
  );
}
