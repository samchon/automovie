import type {
  IAutoMovieAffordance,
  IAutoMovieComputeModelRestExtent,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieOperationState,
  IAutoMoviePanelValue,
} from "@automovie/interface";

import type { IEndpointDomain } from "../../affordance-admission/IEndpointDomain";
import { affordanceFollowedTravel } from "../../affordance-admission/affordanceFollowedTravel";
import { affordanceTravelRange } from "../../affordance-admission/affordanceTravelRange";
import { modelRestExtent } from "../../model-rest-geometry/modelRestExtent";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IBuildingDivision } from "./IBuildingDivision";

/**
 * Divide a model by the joints that open it.
 *
 * What rides a joint moves with it, as `buildingDoor` of automovie `aae68a6b2c`
 * (`building-construction/buildingDoor.ts`) divided a door of one family on one
 * hinge.
 *
 * @param model The model.
 * @param listed Ids of its hinges and sliders that open it.
 * @param path Where the content states the model and its joints.
 * @param report Takes the findings.
 */
export function divideBuildingModel(
  model: IAutoMovieModel,
  listed: readonly string[],
  path: string,
  report: (finding: IEnvironmentFinding) => void,
): IBuildingDivision | null {
  let refused: boolean = false;
  const refuse = (finding: IEnvironmentFinding): void => {
    refused = true;
    report(finding);
  };
  const affordances: readonly IAutoMovieAffordance[] = model.affordances ?? [];
  const byId: Map<string, IAutoMovieAffordance> = new Map(
    affordances.map((affordance) => [affordance.id, affordance]),
  );
  const ranges: Map<string, IBuildingDivision.IRange> = new Map();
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
  const members: IBuildingDivision.IMember[] = [];
  for (const id of inOrder(listed, (joint) => moved(byId.get(joint)!.rides))) {
    const parts: IAutoMovieModelPart[] = carried(id);
    const member: IAutoMovieModel = select(
      model,
      id,
      parts,
      affordances.filter(
        (affordance): boolean =>
          !ranges.has(affordance.id) && moved(affordance.id) === id,
      ),
    );
    const bounds: IAutoMovieComputeModelRestExtent.IResult =
      parts.length === 0 ? null : modelRestExtent(member);
    if (bounds === null)
      refuse({
        kind: "affordance",
        axis: `${path}.joints`,
        value: id,
        reason: `the joint "${id}" moves no measured part`,
        fix: "list only joints that move one",
      });
    else {
      const joint: IAutoMovieAffordance = byId.get(id)!;
      members.push({ joint, parent: moved(joint.rides), model: member, bounds });
    }
  }
  if (refused) return null;
  return {
    fixed: select(
      model,
      "frame",
      carried(null),
      affordances.filter(({ id }): boolean => moved(id) === null),
    ),
    members,
    ranges,
    stand: (id, read): IAutoMovieOperationState => {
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
            value:
              value(joint) * (byId.get(joint)!.kind === "hinge" ? DEG2RAD : 1),
          }),
        ),
      };
    },
  };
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
