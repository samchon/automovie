type Dimension = "width" | "height" | "depth" | "reach" | "slab" | "panel" | "sheet" | "mass";
type Size = "48in" | "60in" | "72in" | "specimen";

export const CONSOLE_SIZES: Readonly<Record<Exclude<Size, "specimen">, Readonly<Partial<Record<Dimension, number>>>>> = {
  "48in": { width: 48 * 0.0254 }, "60in": { width: 60 * 0.0254 }, "72in": { width: 72 * 0.0254 },
};
