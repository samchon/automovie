import type { IAutoMovieAffordance } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeSite } from "../../core/AutoMovieArchetypeSite";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import type { IArchetypeBatch } from "./IArchetypeBatch";
import type { IArchetypeBatchResult } from "./IArchetypeBatchResult";
import { detachArchetypeContacts } from "./detachArchetypeContacts";

/**
 * Project a requested model before handing it to the caller. Without a model
 * demand the view keeps its regular selective readers. A successful projection
 * and its sibling outputs must remain independently mutable.
 */
export function readArchetypeBatch<Id extends string, D extends string>(
  view: AutoMovieArchetype.IView<Id, D>,
  producer: "table" | "car",
  demand: IArchetypeBatch<Id>,
): IArchetypeBatchResult<Id, D> {
  const output: IArchetypeBatchResult<Id, D> = {};
  if (demand.model === true) output.model = view.read({ type: "model" });
  const model: AutoMovieArchetype<Id, D> | undefined = output.model?.success
    ? output.model.value
    : undefined;
  if (demand.properties === true) {
    if (model === undefined)
      output.properties = view.read({ type: "properties" });
    else {
      const { mass, centerOfMass, inertia } = model.properties;
      output.properties = {
        success: true,
        value: { mass, centerOfMass: { ...centerOfMass }, inertia: { ...inertia } },
      };
    }
  }
  if (demand.centerOfMass === true)
    output.centerOfMass = model === undefined
      ? view.read({ type: "centerOfMass" })
      : { success: true, value: { ...model.properties.centerOfMass } };
  if (demand.totalMass === true)
    output.totalMass = model === undefined
      ? view.read({ type: "totalMass" })
      : { success: true, value: model.properties.mass };
  if (demand.parts !== undefined) {
    output.parts = new Map();
    for (const part of demand.parts)
      if (!output.parts.has(part))
        output.parts.set(part, model === undefined
          ? view.read({ type: "partMass", part })
          : Object.hasOwn(model.masses, part)
            ? { success: true, value: model.masses[part]! }
            : refuseArchetypeVariant(producer, "part", part, model.masses));
  }
  if (demand.contacts !== undefined) {
    output.contacts = new Map();
    for (const id of demand.contacts) {
      if (output.contacts.has(id)) continue;
      if (model === undefined) {
        output.contacts.set(id, view.read({ type: "affordance", id }));
        continue;
      }
      const result: AutoMovieArchetype.IAdmission<IAutoMovieAffordance> =
        model.affordanceResult(id);
      if (!result.success) {
        output.contacts.set(id, result);
        continue;
      }
      const { translation, rotation, scale } = result.value.frame;
      const contact: IAutoMovieAffordance<Id> = {
        ...result.value,
        id,
        frame: {
          translation: { ...translation },
          rotation: { ...rotation },
          scale: { ...scale },
        },
      };
      detachArchetypeContacts([contact]);
      output.contacts.set(id, { success: true, value: contact });
    }
  }
  if (demand.sites !== undefined) {
    output.sites = [];
    for (const site of demand.sites) {
      const contact: AutoMovieArchetype.IAdmission<IAutoMovieAffordance<Id>> | undefined =
        output.contacts?.get(site.id);
      if (contact?.success === true)
        output.sites.push(AutoMovieArchetypeSite.at(producer, contact.value, site.u, site.v));
      else output.sites.push(model === undefined
        ? view.read(site)
        : model.siteResult(site.id, site.u, site.v));
    }
  }
  return output;
}
