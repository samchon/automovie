import { describe, expect, it } from "vitest";

import { ModelIssues } from "../model-runtime/ModelIssues";
import { partLook } from "./partLook";

const BOX = { type: "box", width: 0.1, height: 0.1, depth: 0.1 } as const;

describe("partLook", () => {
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
