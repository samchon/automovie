import { describe, expect, it } from "vitest";

import { ModelIssues } from "../model-runtime/ModelIssues";
import { partLook } from "./partLook";

const BOX = { type: "box", width: 0.1, height: 0.1, depth: 0.1 } as const;

describe("partLook", () => {
  it("retains distinct linear swatches and locates contradictory labels", () => {
    const issues = new ModelIssues();
    const baseColor = { r: 0.5, g: 0.25, b: 0.1, a: null, hex: null };
    const read = (r: number, hex: string | null = null) =>
      partLook({ shape: BOX, roughness: 0.4, baseColor: { ...baseColor, r, hex } },
        issues, ["root", "element"]);
    const first = read(0.5);
    expect(first.material?.baseColor).toEqual(baseColor);
    expect(first.unstated).toEqual([]);
    expect(first.material?.id).not.toBe(read(0.50001).material?.id);
    expect(issues.errors).toEqual([]);
    read(0.5, "#ffffff");
    read(1.1);
    expect(issues.errors.map(({ segments }) => segments)).toEqual([
      ["root", "element", "baseColor", "hex"],
      ["root", "element", "baseColor", "r"],
    ]);
  });

  it("preserves emissive radiance and decal flag on distinct material ids", () => {
    const issues = new ModelIssues();
    const plain = partLook(
      { shape: BOX, color: "#ffffff", roughness: 0.4 },
      issues,
      ["root", "element"],
    );
    const glowing = partLook(
      {
        shape: BOX,
        color: "#ffffff",
        roughness: 0.4,
        emissive: { r: 0.8, g: 0.2, b: 0.05, a: null, hex: null },
      },
      issues,
      ["root", "element"],
    );
    const coated = partLook(
      {
        shape: BOX,
        color: "#ffffff",
        roughness: 0.4,
        decal: true,
      },
      issues,
      ["root", "element"],
    );
    expect(issues.errors).toEqual([]);
    expect(plain.material?.emissive).toBeNull();
    expect(plain.material?.decal).toBeUndefined();
    expect(glowing.material?.emissive).toEqual({
      r: 0.8,
      g: 0.2,
      b: 0.05,
      a: null,
      hex: null,
    });
    expect(coated.material?.decal).toBe(true);
    expect(glowing.material?.id).not.toBe(plain.material?.id);
    expect(coated.material?.id).not.toBe(plain.material?.id);
    expect(glowing.material?.id).not.toBe(coated.material?.id);
  });

  it("reads the same look with, without and with another shape", () => {
    const stated = { material: "oak", color: "#80a040", roughness: 0.3, metallic: 0.2, opacity: 0.5 } as const;
    const bad = { ...stated, baseColor: { r: 2, g: 0, b: 0, a: null, hex: null } } as const;
    const shapes = [{}, { shape: BOX }, { shape: { type: "sphere", radius: 3 } }] as const;
    for (const look of [stated, bad]) {
      const read = shapes.map((shape) => {
        const issues = new ModelIssues();
        return { look: partLook({ ...look, ...shape }, issues, ["root", "element"]), errors: issues.errors };
      });
      expect(read[0]!.look.material).not.toBeNull();
      expect(read[0]!.errors.length).toBe(look === bad ? 1 : 0);
      expect(read[1]).toEqual(read[0]);
      expect(read[2]).toEqual(read[0]);
    }
  });

  it("rejects negative emissive channels with a range finding", () => {
    const issues = new ModelIssues();
    const result = partLook(
      {
        shape: BOX,
        color: "#ffffff",
        roughness: 0.5,
        emissive: { r: -0.2, g: 0, b: 0, a: null, hex: null },
      },
      issues,
      ["root", "element"],
    );
    expect(result.material?.emissive).toBeNull();
    expect(issues.errors.some((e) => e.kind === "range")).toBe(true);
  });
});
