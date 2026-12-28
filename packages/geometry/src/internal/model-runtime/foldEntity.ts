import type {
  IAutoMovieEntity,
  IAutoMovieLinkBody,
  IAutoMovieModelProducts,
  IAutoMovieRigidTransform,
  IAutoMovieSuppliedEntity,
  IAutoMovieTransform,
} from "@automovie/interface";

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
 */
export function foldEntity(
  entity: IAutoMovieSuppliedEntity,
  tell: (
    segments: readonly (string | number)[],
    reason: string,
    value: string,
  ) => void,
): IFoldedEntity {
  const { id, root } = entity;
  const frames: Map<string, IAutoMovieTransform> = new Map([
    [root.id, of(root.frame.position, root.frame.rotation)],
  ]);
  const carriers: Map<string, ICarrier> = new Map([
    [root.id, { link: root.id, within: null }],
  ]);
  const bodyPartsByLink: Map<string, string[]> = new Map();
  for (const body of entity.bodies) {
    const link: string = body.link;
    let list: string[] | undefined = bodyPartsByLink.get(link);
    if (!list) bodyPartsByLink.set(link, list = []);
    for (const part of body.parts) list.push(part);
  }
  const joints: IAutoMovieModelProducts.IJoint[] = [];
  let waiting: readonly (readonly [number, IAutoMovieSuppliedEntity.IJoint])[] = [
    ...entity.joints.entries(),
  ];
  while (waiting.length > 0) {
    const left: (readonly [number, IAutoMovieSuppliedEntity.IJoint])[] = [];
    for (const row of waiting)
      if (frames.has(row[1].parent)) hang(...row);
      else left.push(row);
    if (left.length === waiting.length) {
      for (const [index, { child, parent }] of left)
        tell(["joints", index, "parent"], `Link ${child} hangs from ${parent}, which the root does not reach`, parent);
      break;
    }
    waiting = left;
  }

  const bodies: IAutoMovieLinkBody[] = [];
  for (const [index, body] of entity.bodies.entries()) {
    const carrier: ICarrier | undefined = carrierOf(
      ["bodies", index],
      body.link,
    );
    if (carrier) bodies.push(carried(body, carrier));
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
    // The rest of a joint that hangs from the root is stated in the model.
    joints.push({
      id: child,
      ...(link === root.id ? { parent: null, rest: placed } : { parent: link, rest }),
      ...suppliedJoint(motion, (reason) => tell(["joints", index, "motion"], reason, child)),
      motion,
      parts: bodyPartsByLink.get(child) ?? [],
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
