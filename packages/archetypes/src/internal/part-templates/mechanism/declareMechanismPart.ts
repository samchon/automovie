import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../../models/core/AutoMovieArchetypePart";
import { MATERIAL_DENSITIES } from "../../authored-measures/MATERIAL_DENSITIES";
import { sidesAlike } from "../../contact-surfaces/sidesAlike";
import { PART_FRAMES } from "../PART_FRAMES";
import { asPartUse } from "../asPartUse";
import type { IPartContact } from "./IPartContact";
import type { IPartJoint } from "./IPartJoint";
import type { IPartMechanism } from "./IPartMechanism";
import type { IPartPlace } from "./IPartPlace";

/**
 * Declare a thing whose members are laid in one frame of the whole model at rest.
 *
 * A member keeps the model's frame as its own, so both ports of its joint state the same place,
 * and no position is derived here.
 */
export function declareMechanismPart(thing: IPartMechanism): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const ports: Record<string, IAutoMoviePartRef> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: Record<string, NonNullable<IAutoMoviePartAssembly["bands"]>[string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {};
  const contacts: Record<string, Record<string, IPartContact>> = {};

  for (const name of Object.keys(thing.members)) {
    frames[name] = {};
    contacts[name] = {};
  }
  frames.body!.base = port({ at: [0, 0, 0], ...thing.base, accepts: "base" });
  ports.base = A.ref("body", "base");

  /** Joins what a member carries, by its joint or fixed. */
  const hang = (
    name: string,
    carrier: string,
    by: IPartJoint | Omit<IPartPlace, "accepts">,
    target: IAutoMoviePartRef,
  ): void => {
    const source: IAutoMoviePartRef = A.ref(carrier, `${name}Mount`);
    frames[carrier]![source.name] = port(by);
    if (!("type" in by)) {
      joins[name] = A.fixed(source, target);
      return;
    }
    const { type, range, home, drive } = by;
    joins[name] = {
      type,
      from: source,
      to: target,
      range,
      ...(home === undefined ? {} : { home }),
      ...(drive === undefined ? {} : { drive }),
    };
    controls[name] = { joint: name };
  };

  for (const [name, member] of Object.entries(thing.members)) {
    if (name !== "body") {
      const by: IPartJoint | Omit<IPartPlace, "accepts"> = member.joint ?? { at: [0, 0, 0] };
      frames[name]!.root = port({ at: by.at, turn: by.turn, accepts: "base" });
      hang(name, member.on ?? "body", by, A.ref(name, "root"));
    }
    for (const [key, solid] of Object.entries(member.solids ?? {})) {
      const id: string = `${name}-${key}`;
      const leaf = A.use(
        A.leaf({
          element: {
            shape: solid.shape,
            material: solid.material,
            weight: solid.weight ?? {
              type: "density",
              kgPerM3: MATERIAL_DENSITIES[solid.material],
            },
          },
          ports: { origin: port({ at: [0, 0, 0], accepts: "base" }) },
          ...(thing.drawings?.[id] === undefined ? {} : { drawing: thing.drawings[id] }),
        }),
      );
      // A solid may share its name with a contact, which has a place of its own.
      const place: string = `solid-${key}`;
      if (solid.copies === undefined) {
        frames[name]![place] = port(solid);
        uses[id] = leaf;
        joins[id] = A.fixed(A.ref(name, place), A.ref(id, "origin"));
        continue;
      }
      uses[id] = A.repeat(leaf, Object.keys(solid.copies).map((copy) => ({ key: copy })));
      for (const [copy, at] of Object.entries(solid.copies)) {
        frames[name]![`${place}-${copy}`] = port({ at, turn: solid.turn });
        joins[`${id}-${copy}`] = A.fixed(
          A.ref(name, `${place}-${copy}`),
          A.ref(id, "origin", copy),
        );
      }
    }
    for (const [key, contact] of Object.entries(member.sites ?? {})) {
      contacts[name]![key] = contact;
      sites[key] = A.ref(name, key);
      frames[name]![key] = port(contact);
      ports[key] = A.ref(name, key);
    }
    for (const [key, place] of Object.entries(member.ports ?? {})) {
      frames[name]![key] = port(place);
      ports[key] = A.ref(name, key);
    }
  }

  for (const [name, fixture] of Object.entries(thing.fixtures ?? {})) {
    uses[name] = asPartUse(fixture.part);
    hang(name, fixture.on ?? "body", fixture.by, A.ref(name, fixture.port ?? "base"));
    for (const [key, own] of Object.entries(fixture.controls ?? {})) controls[key] = A.ref(name, own);
    for (const [key, own] of Object.entries(fixture.sites ?? {})) sites[key] = A.ref(name, own);
    for (const [key, own] of Object.entries(fixture.ports ?? {})) ports[key] = A.ref(name, own);
    for (const [key, own] of Object.entries(fixture.bands ?? {})) bands[key] = A.ref(name, own);
    if (fixture.tread !== undefined) {
      const { port: axle, radius, width, material } = fixture.tread;
      bands[`${name}Road`] = {
        at: A.ref(name, axle),
        axis: { joint: name },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius,
        interval: [0, width],
        material,
      };
    }
  }

  for (const name of Object.keys(thing.members))
    uses[name] = A.use(
      A.frame(
        frames[name]!,
        Object.fromEntries(
          Object.entries(contacts[name]!).map(([key, { at, turn, ...surface }]) => [
            key,
            { ...surface, frame: { xyz: at, xyzw: turn } },
          ]),
        ),
      ),
    );
  for (const { id } of thing.channels ?? []) controls[id] = { channel: id };

  return A.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    bands,
    rig: {
      ...(thing.channels === undefined ? {} : { channels: thing.channels }),
      ...(thing.couplings === undefined ? {} : { couplings: thing.couplings }),
      ...(thing.pairs === undefined
        ? {}
        : { symmetries: sidesAlike(thing.pairs, "x", (thing.opposed ?? []).map((of) => ({ of }))) }),
    },
    ...(thing.guides === undefined ? {} : { guides: thing.guides }),
    ...(thing.totalKg === undefined ? {} : { totalKg: thing.totalKg }),
  });
}

function port({
  at,
  turn = PART_FRAMES.IDENTITY,
  accepts = "support",
  fit,
}: IPartPlace): IAutoMoviePartPort {
  return {
    frame: { xyz: at, xyzw: turn },
    accepts,
    ...(fit === undefined ? {} : { fit }),
  };
}
