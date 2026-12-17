import type { IAutoMovieInspectionDiagnostics as Packet } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IAssemblyContactReader } from "../../internal/model-assembly/IAssemblyContactReader";
import type { IAssemblyContactRelation } from "../../internal/model-assembly/IAssemblyContactRelation";
import { prepareAssemblyContacts } from "../../internal/model-assembly/prepareAssemblyContacts";
import { CAR_CONTACT_RELATIONS } from "../../internal/road-vehicle-geometry/CAR_CONTACT_RELATIONS";
import { CAR_RECIPE_KINDS } from "../../internal/road-vehicle-geometry/CAR_RECIPE_KINDS";
import { TABLE_CONTACT_RELATIONS } from "../../internal/table-geometry/TABLE_CONTACT_RELATIONS";
import { TABLE_KINDS } from "../../internal/table-geometry/TABLE_KINDS";
import { tableSolidArm } from "../../internal/table-geometry/tableSolidArm";
import type { IArchetypeContactInspection } from "./IArchetypeContactInspection";
import type { IArchetypeContactMember } from "./IArchetypeContactMember";
import { readArchetypeContactModel } from "./readArchetypeContactModel";

/**
 * Inspect only the declared assemblies of stock furniture and vehicle subjects.
 * Their catalogue names carry the kind, which an emitted model alone omits.
 * Reader lifetimes are bounded by the capture scene. Only its explicit
 * inspection callback requests kernels and measurements.
 */
export function inspectArchetypeContacts(
  scope: "furniture" | "vehicles",
): IArchetypeContactInspection {
  const readers: Map<string, IAssemblyContactReader> = new Map();
  const members: Map<string, IArchetypeContactMember> = new Map();
  function declare(
    name: string,
    relations: readonly IAssemblyContactRelation[],
  ): void {
    readers.set(name, prepareAssemblyContacts(relations));
  }
  return {
    bind(object: THREE.Object3D, model: AutoMovieArchetype): void {
      if (model.archetype === (scope === "vehicles" ? "car" : "table"))
        members.set(object.name, { object, model });
    },
    read(time: Packet.ITime, lighting?: string): Packet {
      if (readers.size === 0) {
        if (scope === "vehicles")
          for (const kind of CAR_RECIPE_KINDS)
            declare(`car-${kind}`, CAR_CONTACT_RELATIONS[kind]);
        else
          for (const kind of TABLE_KINDS)
            declare(`table-${kind}`, TABLE_CONTACT_RELATIONS[tableSolidArm(kind)]);
      }
      const coverage: Packet.ICoverage[] = [];
      const findings: Packet.IFinding[] = [];
      const check: string = "assembly-contact";
      for (const [name, reader] of readers) {
        const member: ReturnType<typeof members.get> = members.get(name);
        if (member === undefined) {
          coverage.push({
            check, key: name, required: true, success: false,
            type: "unsupported", reason: "Missing stock assembly",
          });
          continue;
        }
        for (const row of reader(member.model).results) {
          const { relation: rule } = row;
          const a: string = `set/${name}/${rule.a}`;
          const b: string = `set/${name}/${rule.b}`;
          const paths: string[] = a < b ? [a, b] : [b, a];
          const key: string = JSON.stringify([name, rule.type, rule.surface, rule.a, rule.b]);
          const obligation: Packet.ICoverageObligation = {
            check, key, paths, required: true, basis: "static",
          };
          if (row.status !== "measured") {
            coverage.push(row.status === "unsupported"
              ? { ...obligation, success: false, type: "unsupported", reason: row.reasons.join(", ") }
              : { ...obligation, success: false, type: "deferred", reason: row.reason });
            continue;
          }
          coverage.push({ ...obligation, success: true });
          if (row.verdict === "clear" || row.verdict === "join") continue;
          const { distance, pointA } = row.contact;
          const { x, y, z } = member.object.localToWorld(new THREE.Vector3(pointA.x, pointA.y, pointA.z));
          const ambiguous: boolean = row.verdict === "ambiguous";
          findings.push({
            check, key, paths, code: row.verdict,
            category: ambiguous ? "warning" : "error",
            confidence: ambiguous ? "candidate" : "confirmed",
            message: `${name} ${rule.surface} ${rule.type} between ${rule.a} and ${rule.b} is ${row.verdict}`,
            witness: {
              point: { x, y, z },
              measurements: [
                { name: "signed distance", value: distance, unit: "m" },
                { name: "coordinate resolution", value: row.resolution, unit: "m" },
                rule.type === "join"
                  ? { name: "maximum inset", value: rule.inset, unit: "m" }
                  : { name: "minimum clearance", value: rule.minimum, unit: "m" },
              ],
            },
          });
        }
      }
      return {
        scope, time, coverage, findings,
        ...(lighting === undefined ? {} : { model: readArchetypeContactModel(members, lighting) }),
      };
    },
  };
}
