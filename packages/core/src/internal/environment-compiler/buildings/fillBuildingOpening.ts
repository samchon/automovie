import type {
  IAutoMovieAffordance,
  IAutoMovieComputeModelRestExtent,
  IAutoMovieEnvironmentOpeningFill,
  IAutoMovieEnvironmentOpeningFillModel,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieOperationState,
  IAutoMoviePanelValue,
  IAutoMovieTransform,
  IAutoMovieTravelMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IEndpointDomain } from "../../affordance-admission/IEndpointDomain";
import { affordanceFollowedTravel } from "../../affordance-admission/affordanceFollowedTravel";
import { affordanceTravelRange } from "../../affordance-admission/affordanceTravelRange";
import { modelRestExtent } from "../../model-rest-geometry/modelRestExtent";
import { identity } from "../../rigid-transforms/transform/identity";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentModel } from "../IEnvironmentModel";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import type { IBuildingFill } from "./IBuildingFill";
import type { IBuildingLeaf } from "./IBuildingLeaf";
import { passBuildingFill } from "./passBuildingFill";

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
  if (fill.type === "model") return divide(fill, path, depth, context);
  const { width, height } = fill;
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
  const affordances: readonly IAutoMovieAffordance[] = model.affordances ?? [];
  const byId: Map<string, IAutoMovieAffordance> = new Map(
    affordances.map((affordance) => [affordance.id, affordance]),
  );
  const listed: readonly string[] = fill.joints ?? [];
  const ranges: Map<string, ITravel> = new Map();
  for (const [index, id] of listed.entries()) {
    const joint: IAutoMovieAffordance | undefined = byId.get(id);
    const bad: string | null =
      joint === undefined ||
      (joint.kind !== "hinge" && joint.kind !== "slider")
        ? `the model has no hinge or slider "${id}"`
        : ranges.has(id)
          ? `the joint "${id}" is listed twice`
          : joint.travel === undefined && joint.reverse === undefined
            ? `the joint "${id}" has no travel`
            : null;
    if (bad === null) {
      const { minimum, maximum }: IEndpointDomain = affordanceTravelRange(
        joint!,
      );
      ranges.set(id, { minimum: minimum!, maximum: maximum! });
    } else
      refuse({
        kind: "affordance",
        axis: `${path}.joints.${index}`,
        value: id,
        reason: bad,
        fix: "name each hinge or slider that opens it once",
        feasible: {
          kind: "alternatives",
          values: affordances
            .filter(({ kind }): boolean => kind === "hinge" || kind === "slider")
            .map((affordance): string => affordance.id),
        },
      });
  }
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
  for (const [id, value] of Object.entries(fill.values ?? {})) {
    const range: ITravel | undefined = ranges.get(id);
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

  // The listed joint that moves an affordance, itself when it is one.
  const moved = (id: string | undefined): string | null => {
    for (let at: string | undefined = id; at !== undefined; at = byId.get(at)?.rides)
      if (ranges.has(at)) return at;
    return null;
  };
  const owner: Map<string, string | null> = new Map();
  for (const { id, parts } of affordances)
    for (const part of parts ?? []) owner.set(part, moved(id));
  for (const { id, follows } of affordances) {
    if (follows === undefined || ranges.has(id)) continue;
    if (!ranges.has(follows.id) && moved(follows.id) === moved(id)) continue;
    refuse({
      kind: "affordance",
      axis: `${path}.joints`,
      value: id,
      reason: `"${id}" follows "${follows.id}", which the opening moves apart from it`,
      fix: `list "${id}" among the joints`,
    });
  }
  const carried = (joint: string | null): IAutoMovieModelPart[] =>
    model.parts.filter(({ id }): boolean => (owner.get(id) ?? null) === joint);
  const frame: IAutoMovieModel = select(model, "frame", carried(null), []);
  const hole: IAutoMovieComputeModelRestExtent.IResult =
    frame.parts.length === 0 ? null : modelRestExtent(frame);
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
  for (const id of inOrder(listed, (joint) => moved(byId.get(joint)!.rides))) {
    const parts: IAutoMovieModelPart[] = carried(id);
    const box: IAutoMovieComputeModelRestExtent.IResult =
      parts.length === 0 ? null : modelRestExtent(select(model, id, parts, []));
    if (box === null) {
      refuse({
        kind: "affordance",
        axis: `${path}.joints`,
        value: id,
        reason: `the joint "${id}" moves no measured part`,
        fix: "list only joints that move one",
      });
      continue;
    }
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
        reason: `what "${id}" moves reaches ${over} m beyond the frame at rest, and a building records a leaf inside its hole`,
        fix: "keep the leaf inside the frame",
      });
    const joint: IAutoMovieAffordance = byId.get(id)!;
    const least: IAutoMovieVector3 = {
      x: Math.max(box.min.x, hole.min.x),
      y: Math.max(box.min.y, hole.min.y),
      z: joint.frame.translation.z,
    };
    leaves.push({
      joint: id,
      parent: moved(joint.rides),
      model: shift(
        select(
          model,
          id,
          parts,
          affordances.filter(
            (affordance): boolean =>
              !ranges.has(affordance.id) && moved(affordance.id) === id,
          ),
        ),
        least,
      ),
      origin: least,
      width: Math.min(box.max.x, hole.max.x) - least.x,
      height: Math.min(box.max.y, hole.max.y) - least.y,
      motion: travel(joint, ranges.get(id)!, least),
    });
  }
  if (refused) return null;

  const states: IAutoMovieOperationState[] = [
    stand(CLOSED, (): number => 0),
    stand(OPEN, (id: string): number => {
      const { minimum, maximum } = ranges.get(id)!;
      return maximum > 0 ? maximum : minimum;
    }),
  ];
  if (fill.values !== undefined)
    states.push(
      stand(STATED, (id: string): number => fill.values![id] ?? 0),
    );
  const state: IAutoMovieOperationState =
    states[fill.values === undefined ? 0 : 2]!;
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
    frame: {
      ...frame,
      affordances: affordances.filter(
        ({ id }): boolean => moved(id) === null,
      ),
    },
    leaves,
    states: leaves.length === 0 ? [] : states,
    state: state.id,
    sites: new Map(affordances.map((affordance) => [affordance.id, affordance.frame])),
  };

  /** A state from the travel of each joint that follows none. */
  function stand(
    id: string,
    read: (joint: string) => number,
  ): IAutoMovieOperationState {
    const value = (joint: string): number => {
      const { follows } = byId.get(joint)!;
      return follows === undefined
        ? read(joint)
        : affordanceFollowedTravel(follows, value(follows.id));
    };
    return {
      id,
      panels: listed.map(
        (joint: string): IAutoMoviePanelValue => ({
          panel: joint,
          value: value(joint) * unitOf(byId.get(joint)!),
        }),
      ),
    };
  }
}

/** Some parts of a model with what is to be held or touched on them. */
function select(
  model: IAutoMovieModel,
  name: string,
  parts: IAutoMovieModelPart[],
  affordances: IAutoMovieAffordance[],
): IAutoMovieModel {
  return {
    id: name,
    name: model.name === null ? name : `${model.name} ${name}`,
    origin: model.origin,
    parts,
    skeleton: null,
    body: null,
    affordances,
    materials: model.materials,
    ...(model.acoustic === undefined ? {} : { acoustic: model.acoustic }),
    ...(model.images === undefined ? {} : { images: model.images }),
    asset: null,
  };
}

/** The same model about another origin, fixed to what carried it. */
function shift(model: IAutoMovieModel, origin: IAutoMovieVector3): IAutoMovieModel {
  const ids: Set<string> = new Set(
    (model.affordances ?? []).map(({ id }): string => id),
  );
  const move = (frame: IAutoMovieTransform): IAutoMovieTransform => ({
    ...frame,
    translation: {
      x: frame.translation.x - origin.x,
      y: frame.translation.y - origin.y,
      z: frame.translation.z - origin.z,
    },
  });
  return {
    ...model,
    parts: model.parts.map(
      (part: IAutoMovieModelPart): IAutoMovieModelPart => ({
        ...part,
        transform: move(part.transform ?? identity()),
      }),
    ),
    affordances: (model.affordances ?? []).map(
      ({ rides, ...affordance }: IAutoMovieAffordance): IAutoMovieAffordance => ({
        ...affordance,
        frame: move(affordance.frame),
        ...(rides === undefined || !ids.has(rides) ? {} : { rides }),
      }),
    ),
  };
}

/** A joint's travel about the origin of what it moves, in radians or metres. */
function travel(
  joint: IAutoMovieAffordance,
  { minimum, maximum }: ITravel,
  origin: IAutoMovieVector3,
): IAutoMovieTravelMotion {
  const { translation, rotation } = joint.frame;
  const unit: number = unitOf(joint);
  const range: { min: number; max: number } = {
    min: minimum * unit,
    max: maximum * unit,
  };
  return joint.kind === "hinge"
    ? {
        kind: "revolute",
        axis: rotateVector(rotation, { x: 0, y: 1, z: 0 }),
        pivot: {
          x: translation.x - origin.x,
          y: translation.y - origin.y,
          z: translation.z - origin.z,
        },
        ...range,
      }
    : {
        kind: "prismatic",
        axis: rotateVector(rotation, { x: 1, y: 0, z: 0 }),
        ...range,
      };
}

/** What one unit of a joint's value is in the building's record. */
function unitOf({ kind }: IAutoMovieAffordance): number {
  return kind === "hinge" ? DEG2RAD : 1;
}

/** Joints after the ones that carry them. */
function inOrder(
  joints: readonly string[],
  carrier: (joint: string) => string | null,
): string[] {
  const depth = (joint: string): number => {
    const above: string | null = carrier(joint);
    return above === null ? 0 : depth(above) + 1;
  };
  return [...joints].sort(
    (left: string, right: string): number => depth(left) - depth(right),
  );
}

/** Least and greatest value of a joint, in its own unit. */
interface ITravel {
  minimum: number;
  maximum: number;
}

const CLOSED: string = "closed";
const OPEN: string = "open";
const STATED: string = "stated";
