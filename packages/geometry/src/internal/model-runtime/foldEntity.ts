import type {
  IAutoMovieEntity,
  IAutoMovieLinkBody,
  IAutoMovieModelProducts,
  IAutoMovieRigidTransform,
  IAutoMovieSuppliedEntity,
  IAutoMovieTransform,
} from "@automovie/interface";

import { createIndexMinHeap } from "../priority-queue/createIndexMinHeap";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";
import { multiply } from "../rotation/quaternion";
import type { IFoldedEntity } from "./IFoldedEntity";
import { carryEnd } from "./carryEnd";
import { suppliedJoint } from "./suppliedJoint";

/**
 * Order the joints of an entity from outside and let each link that cannot move ride the
 * one before it.
 *
 * What names no link that the root reaches is told and left out.
 *
 * @param tell Hears of it, with its place in the entity.
 * @param chained Whether the reader takes the axes of a joint one by one from its motion, so
 *   that no list of axes is beyond it.
 */
export function foldEntity(
  entity: IAutoMovieSuppliedEntity,
  tell: (
    segments: readonly (string | number)[],
    reason: string,
    value: string,
  ) => void,
  chained: boolean = false,
): IFoldedEntity {
  const { id, root } = entity;
  const frames: Map<string, IAutoMovieTransform> = new Map([
    [root.id, of(root.frame.position, root.frame.rotation)],
  ]);
  const carriers: Map<string, ICarrier> = new Map([
    [root.id, { link: root.id, within: null }],
  ]);
  const bodyPartsByLink: Map<string, string[]> = new Map();
  const joints: IAutoMovieModelProducts.IJoint[] = [];
  const waiting = new Map<string, number[]>();
  for (const [index, joint] of entity.joints.entries()) {
    const parent = joint.parent;
    if (frames.has(parent)) hang(index, joint);
    else {
      const group = waiting.get(parent);
      if (group) group.push(index);
      else waiting.set(parent, [index]);
    }
  }
  if (waiting.size) {
    // Reproduce the original declaration sweeps. A child after its
    // parent can run in the same sweep, an earlier child in the next.
    // Only newly reachable rows enter the queue, once per row.
    const ready = createIndexMinHeap();
    for (const parent of waiting.keys())
      if (frames.has(parent)) release(parent, 1, -1);
    while (ready.size()) {
      const sweep = ready.key();
      const index = ready.pop();
      const joint = entity.joints[index]!;
      hang(index, joint);
      release(joint.child, sweep, index);
    }
    if (waiting.size)
      for (const [index, { child, parent }] of entity.joints.entries())
        if (waiting.has(parent))
          tell(["joints", index, "parent"], `Link ${child} hangs from ${parent}, which the root does not reach`, parent);

    function release(parent: string, sweep: number, at: number): void {
      const group = waiting.get(parent);
      if (!group) return;
      waiting.delete(parent);
      for (const index of group) ready.push(index > at ? sweep : sweep + 1, index);
    }
  }

  const bodies: IAutoMovieLinkBody[] = [];
  for (const [index, body] of entity.bodies.entries()) {
    const carrier: ICarrier | undefined = carrierOf(
      ["bodies", index],
      body.link,
    );
    if (carrier) {
      bodies.push(carried(body, carrier));
      const parts = bodyPartsByLink.get(carrier.link);
      if (parts) for (const part of body.parts) parts.push(part);
    }
  }
  const sites: IAutoMovieEntity["sites"] = [];
  for (const [index, site] of entity.sites.entries()) {
    const carrier: ICarrier | undefined = carrierOf(
      ["sites", index],
      site.link,
    );
    if (!carrier) continue;
    const { link, within } = carrier;
    const { affordance } = site;
    sites.push(
      within === null
        ? site
        : {
            ...site,
            link,
            affordance: {
              ...affordance,
              frame: compose(
                of(within.position, within.rotation),
                affordance.frame,
              ),
            },
          },
    );
  }
  const ends: IAutoMovieModelProducts.IStatedEnd[] = [];
  for (const [index, end] of (entity.ends ?? []).entries()) {
    const carrier: ICarrier | undefined = carrierOf(
      ["ends", index],
      end.from,
      "from",
    );
    if (!carrier) continue;
    const { link, within } = carrier;
    ends.push(within === null ? end : { ...carryEnd(end, within), from: link });
  }
  return {
    entity: { id, root, bodies, sites },
    joints,
    ends,
    frames,
    carrier: (link) => carriers.get(link)?.link,
    within: (link) => carriers.get(link)?.within ?? null,
  };

  function hang(
    index: number,
    { parent, child, frame, motion }: IAutoMovieSuppliedEntity.IJoint,
  ): void {
    if (frames.has(child))
      return tell(["joints", index, "child"], `Two joints move ${child}`, child);
    const { link, within } = carriers.get(parent)!;
    const local: IAutoMovieRigidTransform = within === null
      ? frame
      : prepareCompose(within)(frame);
    const rest: IAutoMovieTransform = of(local.position, local.rotation);
    const placed: IAutoMovieTransform = compose(frames.get(link)!, rest);
    frames.set(child, placed);
    if (motion.type === "axes" && motion.axes.length === 0) {
      carriers.set(child, { link, within: local });
      return;
    }
    carriers.set(child, { link: child, within: null });
    const parts: string[] = [];
    bodyPartsByLink.set(child, parts);
    // The rest of a joint that hangs from the root is stated in the model.
    joints.push({
      id: child,
      ...(link === root.id ? { parent: null, rest: placed } : { parent: link, rest }),
      ...suppliedJoint(motion, (reason) => {
        if (chained === false) tell(["joints", index, "motion"], reason, child);
      }),
      motion,
      parts,
    });
  }

  function carrierOf(
    segments: readonly (string | number)[],
    link: string,
    field: string = "link",
  ): ICarrier | undefined {
    const carrier: ICarrier | undefined = carriers.get(link);
    if (!carrier) tell([...segments, field], `No link ${link}`, link);
    return carrier;
  }
}

function carried(
  body: IAutoMovieLinkBody,
  { link, within }: ICarrier,
): IAutoMovieLinkBody {
  if (within === null) return body;
  const place = prepareCompose(within);
  const shapes = body.shapes.map((shape) => ({
    ...shape,
    transform: place(shape.transform),
  }));
  if (body.body === null) return { ...body, link, shapes };
  const { centerOfMass } = body.body;
  return {
    ...body,
    link,
    shapes,
    body: {
      ...body.body,
      centerOfMass: centerOfMass && preparePoint(within)(centerOfMass),
    },
    principal: body.principal
      ? multiply(within.rotation, body.principal)
      : within.rotation,
  };
}

/** What a link rides. */
interface ICarrier {
  /** The link that moves it, or itself. */
  readonly link: string;

  /** Its frame in that link, or null where it is that link. */
  readonly within: IAutoMovieRigidTransform | null;
}
