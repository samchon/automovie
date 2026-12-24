import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import { supportLift } from "../human-support/supportLift";
import type { IHumanAction } from "./IHumanAction";

/** Follow declared target dependencies from the visible performers only. */
export function frameDemands(
  actions: readonly IHumanAction[],
  selected: Set<string>,
  performers: readonly string[],
  round?: Set<string>,
  props?: Set<string>,
): Map<string, Set<keyof IAutoMovieBodyMeasure>> {
  const names = new Set(performers);
  const measures = new Map<string, Set<keyof IAutoMovieBodyMeasure>>();
  const byOwner = new Map<string, IHumanAction[]>();
  for (const action of actions) {
    const id = action.row.performer;
    const list = byOwner.get(id) ?? [];
    list.push(action);
    byOwner.set(id, list);
  }
  function visit(value: unknown, actor: string): void {
    if (!value || typeof value !== "object") return;
    if ("type" in value && value.type === "reachLeg") {
      const dimensions = measures.get(actor) ??
        new Set<keyof IAutoMovieBodyMeasure>();
      dimensions.add("shankRadius");
      measures.set(actor, dimensions);
    }
    if ("type" in value && value.type === "stand" && "props" in value && value.props &&
        typeof value.props === "object" && "on" in value.props && typeof value.props.on === "string") {
      if (names.has(value.props.on)) selected.add(value.props.on);
      else props?.add(value.props.on);
    }
    if ("type" in value && value.type === "place" && "name" in value &&
        (value.name === "segmentSkin" ||
          value.name === "palmSection" ||
          value.name === "stack")) {
      const dimensions = measures.get(actor) ??
        new Set<keyof IAutoMovieBodyMeasure>();
      if (value.name !== "stack") dimensions.add("hand");
      if (value.name !== "segmentSkin") dimensions.add("handBreadth");
      measures.set(actor, dimensions);
    }
    if (
      round &&
      "type" in value &&
      value.type === "centre" &&
      "entity" in value &&
      typeof value.entity === "string"
    )
      round.add(value.entity);
    if (
      round &&
      "radii" in value &&
      value.radii &&
      typeof value.radii === "object"
    )
      for (const [id, scale] of Object.entries(value.radii))
        if (scale) round.add(id);
    if ("type" in value && value.type === "footwork" && "props" in value) {
      const props = value.props;
      if (props && typeof props === "object" && "steps" in props && Array.isArray(props.steps) &&
          props.steps.some((step) => !step.slide) && "lift" in props && props.lift && typeof props.lift === "object" &&
          "stature" in props.lift && props.lift.stature) {
        const dimensions = measures.get(actor) ??
          new Set<keyof IAutoMovieBodyMeasure>();
        dimensions.add("stature");
        measures.set(actor, dimensions);
      }
    }
    if ("shares" in value && value.shares && typeof value.shares === "object") {
      const length = value;
      const id = "person" in length && typeof length.person === "string"
        ? length.person
        : actor;
      for (const [name, share] of Object.entries(value.shares)) {
        if (!share) continue;
        const dimensions = measures.get(id) ??
          new Set<keyof IAutoMovieBodyMeasure>();
        dimensions.add(name as keyof IAutoMovieBodyMeasure);
        measures.set(id, dimensions);
        if (names.has(id)) selected.add(id);
      }
    }
    for (const [key, child] of Object.entries(value)) {
      if (props && typeof child === "string" && !(key === "subject" &&
        names.has(child)) &&
          (key === "prop" || key === "entity" ||
          key === "subject" || key === "carrier" || key === "obstacle" || key === "object" ||
          key === "staff" || key === "textile" || key === "board" || key === "garment" || key === "item" ||
          key === "keyboard" || key === "held" || key === "bow")) props.add(child);
      if (typeof child === "string" && (key === "entity" || key === "performer" ||
          key === "partner" || key === "subject") && names.has(child)) selected.add(child);
      else if (typeof child === "object") {
        // A planted elbow offsets each forearm axis from its own supporting face.
        if (key === "roles" && "elbows" in value && Array.isArray(child))
          for (const role of child) {
            if (typeof role?.subject !== "string" || !names.has(role.subject))
              continue;
            const dimensions = measures.get(role.subject) ??
              new Set<keyof IAutoMovieBodyMeasure>();
            dimensions.add("forearmRadius");
            measures.set(role.subject, dimensions);
          }
        // Shared placement is evaluated in the first role's frame, even for a later role.
        const owner = key === "at" && "roles" in value && Array.isArray(value.roles)
          ? value.roles[0]?.subject
          : undefined;
        visit(child, typeof owner === "string" ? owner : actor);
      }
    }
  }
  // Set iteration includes performers discovered through another actor's targets.
  for (const id of selected) for (const action of byOwner.get(id) ?? []) {
    if (
      action.parts.some(
      (part) => part.type === "swim" || (part.type === "support" && part.props.keys?.some(supportLift)),
    )
    ) {
      const dimensions = measures.get(id) ??
        new Set<keyof IAutoMovieBodyMeasure>();
      dimensions.add("stature");
      measures.set(id, dimensions);
    }
    visit(action.parts, id);
  }
  return measures;
}
