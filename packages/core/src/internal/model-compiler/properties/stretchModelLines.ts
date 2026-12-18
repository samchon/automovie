import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieModelAnchor,
  IAutoMovieModelLine,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import { prepareRelative } from "../../rigid-transforms/rigidTransform/prepareRelative";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { UP } from "../../vectors/vector3/UP";
import type { IModelContacts } from "../IModelContacts";
import type { IModelContext } from "../IModelContext";
import type { IModelMember } from "../IModelMember";
import { attemptModel } from "../attemptModel";
import type { IModelLocation } from "../IModelLocation";
import { locateModelAnchor } from "../locateModelAnchor";
import type { IModelPartReading } from "../IModelPartReading";
import { readModelPart } from "../readModelPart";
import { holdModelLine } from "./holdModelLine";

/**
 * State where each taut line is made fast and turn the sites that hold one
 * inside its length, so that their `+X` follows it.
 *
 * @param contacts The joints and sites; a held one's frame is replaced.
 */
export function stretchModelLines(
  context: IModelContext,
  contacts: IModelContacts,
): IAutoMovieCompiledModel.ILine[] {
  const { affordances } = contacts;
  const spans: IAutoMovieCompiledModel.ILine[] = [];
  const held: Map<string, IAutoMovieVector3> = new Map();
  for (const line of context.declaration.lines ?? [])
    attemptModel(context, "parameter", line.id, line, (): void => {
      const member: IModelMember = context.members.get(line.id)!;
      for (const end of [line.from, line.to])
        if (end.overhang !== undefined)
          holdLine(member, end, affordances, held);
      spans.push({
        id: line.id,
        from: fasten(context, line.from),
        to: fasten(context, line.to),
        radius: line.radius,
        length: line.length ?? null,
      });
    });
  for (const member of context.members.values()) {
    if (member.form!.nested === null) continue;
    const { model } = member.form!.nested;
    for (const span of model.spans)
      attemptModel(context, "parameter", member.id, span.id, (): void => {
        spans.push({
          ...span,
          id: `${member.id}/${span.id}`,
          from: nest(context, contacts, member, span.from),
          to: nest(context, contacts, member, span.to),
        });
      });
  }
  return spans;
}

function holdLine(
  member: IModelMember,
  end: IAutoMovieModelLine.IEnd,
  affordances: IAutoMovieAffordance[],
  held: Map<string, IAutoMovieVector3>,
): void {
  if (end.offset !== undefined || end.reach !== undefined)
    throw new Error(`"${end.contact}" holds the line at its own point only`);
  const slot: number = affordances.findIndex(
    (affordance: IAutoMovieAffordance): boolean =>
      affordance.id === end.contact,
  );
  const site: IAutoMovieAffordance = affordances[slot]!;
  affordances[slot] = holdModelLine(
    site,
    {
      along: rotateVector(member.frame!.rotation, UP),
      length: (
        member.form!.solids[0]!.geometry as { shape: { height: number } }
      ).shape.height,
      overhang: end.overhang!,
    },
    held,
  );
}

/** Where an end is fixed: a joint's or site's origin, or a point of a part. */
function fasten(
  context: IModelContext,
  end: IAutoMovieModelLine.IEnd,
): IAutoMovieCompiledModel.ILineEnd {
  const { contact, overhang } = end;
  if (
    contact !== undefined &&
    end.offset === undefined &&
    end.reach === undefined
  )
    return {
      type: "affordance",
      affordance: contact,
      ...(overhang === undefined ? {} : { overhang }),
    };
  const { member, frame }: IModelLocation = locateModelAnchor(context, end);
  if (member === null)
    return { type: "part", part: null, at: { ...frame.position } };
  const part: IModelPartReading = readModelPart(context, owner(context, end));
  const own: IAutoMovieRigidTransform | undefined =
    part.solids[0]?.[1] ?? part.drawn[0]?.[1];
  return {
    type: "part",
    part: part.ids[0]!,
    at: prepareRelative(
      own === undefined ? part.frame : prepareCompose(part.frame)(own),
    )(frame).position,
  };
}

/** The part an anchor stands on, through the joint or site it starts at. */
function owner(context: IModelContext, anchor: IAutoMovieModelAnchor): string {
  if (anchor.part !== null) return anchor.part;
  const own: IAutoMovieModelAnchor | undefined = context.contacts.get(
    anchor.contact!,
  )?.at;
  if (own === undefined)
    throw new Error(
      `a point beside "${anchor.contact}" names the part it is fixed to`,
    );
  return owner(context, own);
}

/** A nested line's end in the enclosing model. */
function nest(
  context: IModelContext,
  contacts: IModelContacts,
  member: IModelMember,
  end: IAutoMovieCompiledModel.ILineEnd,
): IAutoMovieCompiledModel.ILineEnd {
  if (end.type === "affordance")
    return { ...end, affordance: `${member.id}/${end.affordance}` };
  if (end.part !== null) return { ...end, part: `${member.id}/${end.part}` };
  const point: IAutoMovieRigidTransform = prepareCompose(member.frame!)({
    position: end.at,
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
  const carrier: string | undefined = contacts.groups.get(member.id);
  if (carrier === undefined)
    return { type: "part", part: null, at: point.position };
  // The nested model moves, so a part the same joint carries holds the point.
  const { ids, solids, drawn } = readModelPart(context, member.id);
  const i: number = ids.findIndex(
    (id: string): boolean => contacts.carriers.get(id) === carrier,
  );
  const part = (solids.length === ids.length ? solids : drawn)[i];
  if (part === undefined)
    throw new Error(
      `"${carrier}" carries no part of its own to hold the line's fixed end`,
    );
  return {
    type: "part",
    part: ids[i]!,
    at: prepareRelative(prepareCompose(member.frame!)(part[1]))(point).position,
  };
}
