import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareDependencyPlan } from "../dependency/prepareDependencyPlan";
import { prepareParent } from "../rigid-transforms/rigidTransform/prepareParent";
import { addScaled } from "../vectors/vector3/addScaled";
import type { IModelContext } from "./IModelContext";
import type { IModelForm } from "./IModelForm";
import type { IModelMember } from "./IModelMember";
import { MODEL_CLOSED } from "./MODEL_CLOSED";
import { MODEL_ORIGIN } from "./MODEL_ORIGIN";
import { attemptModel } from "./attemptModel";
import { clearModelParts } from "./clearModelParts";
import { compileModelDeclaration } from "./compileModelDeclaration";
import { createModelError } from "./createModelError";
import { findModelMember } from "./findModelMember";
import type { ModelOwnShape } from "./ModelOwnShape";
import { formModelShape } from "./formModelShape";
import { keyModelRise } from "./keyModelRise";
import { keyModelShape } from "./keyModelShape";
import type { IModelLaying } from "./IModelLaying";
import { laidModelService } from "./laidModelService";
import type { IModelLocation } from "./IModelLocation";
import { locateModelAnchor } from "./locateModelAnchor";
import { lowestModelPoint } from "./lowestModelPoint";
import { placeModelAnchor } from "./placeModelAnchor";
import { raiseModelAnchor } from "./raiseModelAnchor";
import { readModelAnchor } from "./readModelAnchor";
import { scaleModelChain } from "./scaleModelChain";
import { settleModel } from "./settleModel";
import { listModelShapeAnchors } from "./shapes/listModelShapeAnchors";
import { settleModelShape } from "./shapes/settleModelShape";
import { windModelTorus } from "./shapes/windModelTorus";

/**
 * Compute every part's form and frame, each after the parts its anchors read.
 *
 * The first connection to a part places it at `parent anchor * inverse(child
 * anchor)`, as `RigidJoint.relative_to` of build123d `fce780c8c0`
 * (`src/build123d/joints.py`) does. A circle of parts is refused with its ids.
 *
 * @returns The connections that place nothing and close a loop.
 */
export function placeModelMembers(
  context: IModelContext,
): readonly IAutoMovieModelConnection[] {
  const members: IModelMember[] = [...context.members.values()];
  const slots: Map<string, number> = new Map(
    members.map(({ id }: IModelMember, i: number): [string, number] => [id, i]),
  );
  const laid: (IModelLaying | null)[] = members.map(laidModelService);
  const placing: Map<IModelMember, IAutoMovieModelConnection> = new Map();
  const closing: IAutoMovieModelConnection[] = [];
  for (const connection of context.declaration.connections ?? [])
    attemptModel(
      context,
      "parameter",
      connection.child.part,
      connection,
      (): void => {
        const child: IModelMember = findModelMember(
          context,
          connection.child.part,
        ).member;
        if (
          connection.parent.part !== null &&
          findModelMember(context, connection.parent.part).member === child
        )
          throw new Error("a part cannot be connected to itself");
        if (laid[slots.get(child.id)!] === null && !placing.has(child))
          placing.set(child, connection);
        else if (connection.clear !== undefined)
          throw new Error("only the connection that places a part clears others");
        else closing.push(connection);
      },
    );

  // A part whose form alone is read, and which forms apart from any anchor or
  // other part, is formed first and placed in its own turn: reading its form
  // waits for no frame, so it closes no circle.
  const early: Set<IModelMember> = new Set();
  const formRows: number[][] = members.map((): number[] => []);
  const rows: number[][] = members.map((member, i: number): number[] => {
    const reads: Set<string> = new Set();
    const formRead = (name: string): void => {
      const read: IModelMember = findModelMember(context, name).member;
      if (formsAlone(read)) {
        early.add(read);
        formRows[i]!.push(slots.get(read.id)!);
      } else reads.add(read.id);
    };
    attemptModel(context, "parameter", member.id, null, (): void => {
      const laying: IModelLaying | null = laid[i]!;
      if (laying !== null) {
        for (const anchor of laying.reads.anchors ?? [])
          readModelAnchor(context, anchor, reads);
        for (const name of laying.reads.parts ?? [])
          reads.add(findModelMember(context, name).member.id);
        for (const name of laying.reads.forms ?? []) formRead(name);
        for (const name of clearOf(member)?.with ?? [])
          findModelMember(context, name);
        return;
      }
      const shape: IAutoMovieModelShape = member.element!.shape;
      // A coiled rope holds what the parts named have not used up.
      if (shape.type === "torus")
        for (const name of shape.winds?.after ?? []) formRead(name);
      for (const anchor of listModelShapeAnchors(shape))
        readModelAnchor(context, anchor, reads);
      const connection: IAutoMovieModelConnection | undefined =
        placing.get(member);
      if (connection === undefined) return;
      readModelAnchor(context, connection.parent, reads);
      for (const name of connection.clear?.parts ?? [])
        reads.add(findModelMember(context, name).member.id);
      for (const name of connection.clear?.with ?? [])
        findModelMember(context, name);
      const own: Set<string> = new Set();
      readModelAnchor(context, connection.child, own);
      own.delete(member.id);
      for (const id of own) reads.add(id);
    });
    return [...reads].map((id: string): number => slots.get(id)!);
  });
  if (context.errors.length !== 0) return closing;

  const plan = prepareDependencyPlan(rows, "declaration");
  if (!plan.success) {
    for (const { witness } of plan.errors) {
      const ids: string[] = witness.map((i: number): string => members[i]!.id);
      context.errors.push(
        createModelError({
          kind: "parameter",
          archetype: context.declaration.dimensions.family,
          axis: ids.join(" > "),
          value: ids,
          reason: `each of these parts is placed by the next: ${ids.join(", ")}`,
          fix: "place one of them on the model or on a part outside the circle",
        }),
      );
    }
    return closing;
  }
  const order = plan.value.select(
    members.map((_: IModelMember, i: number): number => i),
  );
  if (!order.success) return closing;
  const { value: dependencies } = plan;
  for (const member of members)
    if (early.has(member))
      attemptModel(context, "parameter", member.id, member.element, (): void => {
        member.form = formOf(context, member, member.element!.shape);
      });
  const tried: Set<IModelMember> = new Set();
  const standing: [IModelMember, IAutoMovieModelAnchor.IStand][] = [];
  const scaled: [bar: IModelMember, last: string][] = [];
  for (const i of order.value) {
    const member: IModelMember = members[i]!;
    tried.add(member);
    // A part read by one left out where its anchors meet is refused.
    const gone: number | undefined =
      context.left.size === 0
        ? undefined
        : [...rows[i]!, ...formRows[i]!].find((slot: number): boolean =>
            context.left.has(members[slot]!.id),
          );
    if (gone !== undefined) {
      attemptModel(context, "parameter", member.id, member.element, (): void => {
        throw new Error(
          `it reads "${members[gone]!.id}", which is left out where its anchors meet`,
        );
      });
      continue;
    }
    // A part that stands on a refused one has no finding of its own.
    if (
      rows[i]!.some((slot: number): boolean => members[slot]!.frame === null) ||
      formRows[i]!.some((slot: number): boolean => members[slot]!.form === null)
    )
      continue;
    const stands: IAutoMovieModelAnchor.IStand | undefined = [
      ...(laid[i]?.reads.anchors ?? []),
      ...(placing.has(member) ? [placing.get(member)!.parent] : []),
    ].find(
      (anchor: IAutoMovieModelAnchor): boolean =>
        anchor.stands !== undefined &&
        !context.rises.has(keyModelRise(anchor.stands)),
    )?.stands;
    if (stands !== undefined) {
      const hanging: IModelMember[] = openOf([stands.part]);
      if (hanging.some((one) => one !== member && tried.has(one))) continue;
      const hangs: boolean = attemptModel(
        context,
        "parameter",
        member.id,
        stands,
        (): void => {
          if (!hanging.includes(member))
            throw new Error(`"${stands.part}" does not hang from its anchor`);
        },
      );
      if (!hangs || !raiseModelAnchor(context, stands, hanging, lay)) continue;
      standing.push([member, stands]);
    }
    const shape: IAutoMovieModelShape | undefined = member.element?.shape;
    if (shape?.type === "strut" && shape.scale !== undefined) {
      const { from, scale } = shape;
      let ready: boolean = false;
      attemptModel(context, "parameter", member.id, scale, (): void => {
        const bars: readonly string[] = scale.chain.map(
          (name: string): string => findModelMember(context, name).member.id,
        );
        const last: string | undefined = bars.at(-1);
        const hanging: IModelMember[] = last === undefined ? [] : openOf([last]);
        if (bars[0] !== member.id || !bars.every(hangs))
          throw new Error(
            "the chain it scales does not hang from it, one bar from another",
          );
        if (hanging.some((one) => one !== member && tried.has(one))) return;
        ready = scaleModelChain(context, from, bars, hanging, lay);
        scaled.push([member, last!]);

        function hangs(id: string): boolean {
          return hanging.includes(context.members.get(id)!);
        }
      });
      if (!ready) continue;
    }
    const clear: IAutoMovieModelConnection.IClear | undefined = clearOf(member);
    if (!lay(member) || clear === undefined) continue;
    const others: readonly string[] = clear.with ?? [];
    const along: IModelMember[] = openOf(others);
    if (along.every(lay))
      attemptModel(context, "parameter", member.id, clear, (): void => {
        const { toward, shift } = clearModelParts(context, clear, [
          member.id,
          ...others,
        ]);
        const { position, rotation } = member.frame!;
        member.frame = {
          position: addScaled(position, toward, shift),
          rotation,
        };
      });
    for (const one of along) one.frame = null;
  }
  if (context.errors.length !== 0) return closing;
  for (const id of context.left) context.members.delete(id);
  for (const [member, stands] of standing)
    attemptModel(context, "parameter", member.id, stands, (): void => {
      const { y } = placeModelAnchor(context, stands).position;
      if (!(Math.abs(y) <= MODEL_CLOSED))
        throw new Error(
          `"${stands.part}" is also held by another place, so it stands at ${y} m and not on the floor`,
        );
    });
  for (const [bar, last] of scaled)
    attemptModel(context, "parameter", bar.id, last, (): void => {
      const height: number = lowestModelPoint(context, last);
      if (!(Math.abs(height) <= MODEL_CLOSED))
        throw new Error(
          `"${last}" does not hang at the end of the scaled chain, so it stands at ${height} m and not on the floor`,
        );
    });
  const { name } = context.declaration;
  attemptModel(context, "parameter", name, name, (): void =>
    settleModel(context),
  );
  return closing;

  /**
   * Whether a part's form waits for nothing: no service lays it, no anchor
   * shapes it and it winds after no other part.
   */
  function formsAlone(member: IModelMember): boolean {
    const shape: IAutoMovieModelShape | undefined = member.element?.shape;
    return (
      shape !== undefined &&
      laid[slots.get(member.id)!] === null &&
      listModelShapeAnchors(shape).length === 0 &&
      !(shape.type === "torus" && (shape.winds?.after?.length ?? 0) !== 0)
    );
  }

  /** What a placed part keeps its gap from. */
  function clearOf(
    member: IModelMember,
  ): IAutoMovieModelConnection.IClear | undefined {
    const shape: IAutoMovieModelShape | undefined = member.element?.shape;
    return shape?.type === "strut" ? shape.clear : placing.get(member)?.clear;
  }

  /** The parts not laid yet that the named ones need, in laying order. */
  function openOf(names: readonly string[]): IModelMember[] {
    const chain = dependencies.select(
      names.map(
        (one: string): number =>
          slots.get(findModelMember(context, one).member.id)!,
      ),
    );
    return (chain.success ? chain.value : [])
      .map((slot: number): IModelMember => members[slot]!)
      .filter(({ frame }: IModelMember): boolean => frame === null);
  }

  /** Build and place one part, once those it reads are placed. */
  function lay(member: IModelMember): boolean {
    attemptModel(context, "parameter", member.id, member.element, (): void => {
      if (
        member.element?.drawn === true &&
        member.element.shape.type !== "extrusion"
      )
        throw new Error("only an extrusion is drawn as one surface");
      const laying: IModelLaying | null = laid[slots.get(member.id)!]!;
      if (laying !== null) {
        if (laying.leaves(context)) {
          context.left.add(member.id);
          return;
        }
        const { form, frame } = laying.lay(context);
        member.form = form;
        member.frame = frame;
        return;
      }
      const { shape } = member.element!;
      // Points that anchors give lie in the part's frame, which comes first.
      const waits: boolean = listModelShapeAnchors(shape).length !== 0;
      if (!waits && !early.has(member)) member.form = formOf(context, member, shape);
      if (!waits && member.form === null) return;
      const connection: IAutoMovieModelConnection | undefined =
        placing.get(member);
      let frame: IAutoMovieRigidTransform = MODEL_ORIGIN;
      if (connection !== undefined) {
        if (waits && connection.clear !== undefined)
          throw new Error(
            "its points are placed by anchors, so it cannot move to clear others",
          );
        const child: IModelLocation = locateModelAnchor(
          context,
          connection.child,
        );
        if (child.member !== member)
          throw new Error("its connection's anchor stands on another part");
        frame = prepareParent(child.frame)(
          placeModelAnchor(context, connection.parent),
        );
      }
      if (waits)
        member.form = formOf(
          context,
          member,
          settleModelShape(
            shape,
            frame,
            (anchor: IAutoMovieModelAnchor): IAutoMovieVector3 =>
              placeModelAnchor(context, anchor).position,
          ),
        );
      if (member.form !== null) member.frame = frame;
    });
    return member.frame !== null;
  }
}

/** One form for every equal shape; `null` when a nested model is refused. */
function formOf(
  context: IModelContext,
  member: IModelMember,
  shape: IAutoMovieModelShape,
): IModelForm | null {
  const { drawn = false } = member.element!;
  const turns: number =
    shape.type === "torus" ? windModelTorus(context, shape) : 1;
  const key: string = keyModelShape(
    turns === 1 && !drawn ? shape : { shape, turns, drawn },
  );
  const known: IModelForm | undefined = context.forms.get(key);
  if (known !== undefined) return known;
  let form: IModelForm;
  if (shape.type === "assembly") {
    const nested = compileModelDeclaration(shape.model, context.forms);
    if (!nested.success) {
      for (const error of nested.errors)
        context.errors.push({
          ...error,
          axis: `${member.id}/${error.axis}`,
          path: `${member.id}/${error.path}`,
        });
      return null;
    }
    form = { solids: [], drawn: null, surface: null, nested: nested.value };
  } else form = formModelShape(shape as ModelOwnShape, turns, drawn);
  context.forms.set(key, form);
  return form;
}
