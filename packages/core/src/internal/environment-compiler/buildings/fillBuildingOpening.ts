import type {
  IAutoMovieAffordance,
  IAutoMovieComputeModelRestExtent,
  IAutoMovieEnvironmentOpeningFill,
  IAutoMovieEnvironmentOpeningFillModel,
  IAutoMovieEnvironmentOpeningFillVoid,
  IAutoMovieOperationState,
} from "@automovie/interface";

import { modelRestExtent } from "../../model-rest-geometry/modelRestExtent";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentModel } from "../IEnvironmentModel";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import type { IBuildingDivision } from "./IBuildingDivision";
import type { IBuildingFill } from "./IBuildingFill";
import type { IBuildingLeaf } from "./IBuildingLeaf";
import { divideBuildingModel } from "./divideBuildingModel";
import { passBuildingFill } from "./passBuildingFill";
import { seatBuildingLeaf } from "./seatBuildingLeaf";

/**
 * Read what an opening holds, and divide a door or window into its fixed frame
 * and one model for each joint that opens it.
 *
 * Follows `buildingDoor` of automovie `aae68a6b2c`
 * (`building-construction/buildingDoor.ts`), which divided one door of one
 * family on one hinge: the hole is the extent of the fixed parts, and the leaf
 * takes with it what rides its hinge.
 *
 * @param fill What the opening holds.
 * @param path Where the building states it.
 * @param depth Thickness of the wall, metres.
 * @param context Reads the model and takes the findings.
 */
export function fillBuildingOpening(
  fill: IAutoMovieEnvironmentOpeningFill,
  path: string,
  depth: number,
  context: IEnvironmentDraftContext,
): IBuildingFill | null {
  const type: unknown = fill.type;
  if (type === "model")
    return divide(
      fill as IAutoMovieEnvironmentOpeningFillModel,
      path,
      depth,
      context,
    );
  if (type !== "void") {
    context.report({
      kind: "parameter",
      axis: `${path}.type`,
      value: type,
      reason: `"${String(type)}" is no opening fill`,
      fix: 'state a "void" or a "model" fill',
    });
    return null;
  }
  const { width, height } = fill as IAutoMovieEnvironmentOpeningFillVoid;
  const admitted: boolean[] = Object.entries({ width, height }).map(
    ([name, value]): boolean =>
      admitEnvironmentNumber(
        `${path}.${name}`,
        value,
        { minimum: 0, maximum: null, unit: "m", open: "minimum" },
        context.report,
      ),
  );
  return admitted.includes(false)
    ? null
    : {
        width,
        height,
        clear: { center: 0, foot: 0, width, height },
        passable: true,
        frame: null,
        leaves: [],
        states: [],
        state: CLOSED,
        sites: new Map(),
      };
}

function divide(
  fill: IAutoMovieEnvironmentOpeningFillModel,
  path: string,
  depth: number,
  context: IEnvironmentDraftContext,
): IBuildingFill | null {
  const read: IEnvironmentModel | null = context.model(
    fill.model,
    `${path}.model`,
  );
  if (read === null) return null;
  const { model } = read;
  let refused: boolean = false;
  const refuse = (finding: IEnvironmentFinding): void => {
    refused = true;
    context.report(finding);
  };
  const division: IBuildingDivision | null = divideBuildingModel(
    model,
    fill.joints ?? [],
    path,
    refuse,
  );
  const affordances: readonly IAutoMovieAffordance[] = model.affordances ?? [];
  const byId: Map<string, IAutoMovieAffordance> = new Map(
    affordances.map((affordance) => [affordance.id, affordance]),
  );
  const aperture: IAutoMovieAffordance | undefined =
    fill.aperture === undefined ? undefined : byId.get(fill.aperture);
  if (fill.aperture !== undefined && aperture?.kind !== "aperture")
    refuse({
      kind: "affordance",
      axis: `${path}.aperture`,
      value: fill.aperture,
      reason: `the model has no aperture "${fill.aperture}"`,
      fix: "name the site of its clear passage, or none",
      feasible: {
        kind: "alternatives",
        values: affordances
          .filter(({ kind }): boolean => kind === "aperture")
          .map(({ id }): string => id),
      },
    });
  if (aperture !== undefined)
    for (const name of ["width", "height"] as const) {
      const value: number | undefined = aperture[name];
      if (value === undefined)
        refuse({
          kind: "parameter",
          axis: `${path}.aperture.${name}`,
          value: null,
          reason: `the aperture "${fill.aperture}" states no ${name}`,
          fix: "give the aperture a positive width and height",
        });
      else
        admitEnvironmentNumber(
          `${path}.aperture.${name}`,
          value,
          { minimum: 0, maximum: null, unit: "m", open: "minimum" },
          refuse,
        );
    }
  if (division === null) return null;
  const { fixed, members, ranges, stand } = division;
  for (const [id, value] of Object.entries(fill.values ?? {})) {
    const range: IBuildingDivision.IRange | undefined = ranges.get(id);
    const axis: string = `${path}.values.${id}`;
    if (range === undefined || byId.get(id)!.follows !== undefined)
      refuse({
        kind: "parameter",
        axis,
        value,
        reason:
          range === undefined
            ? `"${id}" is none of the joints that open it`
            : `the joint "${id}" follows "${byId.get(id)!.follows!.id}" and has no value of its own`,
        fix: "give a value to a listed joint that follows no other",
      });
    else if (
      !admitEnvironmentNumber(
        axis,
        value,
        {
          ...range,
          unit: byId.get(id)!.kind === "hinge" ? "degrees" : "m",
        },
        context.report,
      )
    )
      refused = true;
  }
  if (refused) return null;

  const hole: IAutoMovieComputeModelRestExtent.IResult =
    fixed.parts.length === 0 ? null : modelRestExtent(fixed);
  if (hole === null) {
    refuse({
      kind: "parameter",
      axis: `${path}.model`,
      value: model.id,
      reason: "the model has no measured part that its joints leave in place, and that frame gives the hole",
      fix: "give it a frame or state fewer joints",
    });
    return null;
  }
  const middle: number = (hole.min.x + hole.max.x) / 2;
  if (
    Math.abs(middle) > ENVIRONMENT_TOUCH ||
    Math.abs(hole.min.y) > ENVIRONMENT_TOUCH
  )
    refuse({
      kind: "parameter",
      axis: `${path}.model`,
      value: { x: middle, y: hole.min.y },
      reason: `the model's origin lies (${-middle}, ${-hole.min.y}) m from the middle of its frame's foot`,
      fix: "put the model's origin at the middle of the frame's foot",
    });

  const leaves: IBuildingLeaf[] = [];
  for (const member of members) {
    const { joint, bounds: box } = member;
    const over: number = Math.max(
      hole.min.x - box.min.x,
      box.max.x - hole.max.x,
      hole.min.y - box.min.y,
      box.max.y - hole.max.y,
    );
    if (over > ENVIRONMENT_TOUCH)
      refuse({
        kind: "parameter",
        axis: `${path}.model`,
        value: over,
        reason: `what "${joint.id}" moves reaches ${over} m beyond the frame at rest, and a building records a leaf inside its hole`,
        fix: "keep the leaf inside the frame",
      });
    leaves.push(
      seatBuildingLeaf(member, ranges.get(joint.id)!, {
        min: {
          x: Math.max(box.min.x, hole.min.x),
          y: Math.max(box.min.y, hole.min.y),
        },
        max: {
          x: Math.min(box.max.x, hole.max.x),
          y: Math.min(box.max.y, hole.max.y),
        },
      }),
    );
  }
  if (refused) return null;

  const values: Readonly<Record<string, number>> = fill.values ?? {};
  const opened: boolean = Object.values(values).some(
    (value): boolean => value !== 0,
  );
  const states: IAutoMovieOperationState[] = [
    stand(CLOSED, (): number => 0),
    stand(OPEN, (id: string): number => {
      if (opened) return values[id] ?? 0;
      const { minimum, maximum } = ranges.get(id)!;
      return maximum > 0 ? maximum : minimum;
    }),
  ];
  const state: IAutoMovieOperationState = states[opened ? 1 : 0]!;
  const clear: IBuildingFill.IClear | null =
    aperture === undefined
      ? null
      : {
          center: aperture.frame.translation.x,
          foot: aperture.frame.translation.y,
          width: aperture.width!,
          height: aperture.height!,
        };
  return {
    width: hole.max.x - hole.min.x,
    height: hole.max.y - hole.min.y,
    clear,
    passable:
      clear !== null && passBuildingFill(leaves, state.panels, clear, depth),
    frame: fixed,
    leaves,
    states: leaves.length === 0 ? [] : states,
    state: state.id,
    sites: new Map(affordances.map((affordance) => [affordance.id, affordance.frame])),
  };
}

const CLOSED: string = "closed";
const OPEN: string = "open";
