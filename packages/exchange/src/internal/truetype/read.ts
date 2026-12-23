import { formatCount } from "../text/formatCount";
import type { IGlyphComponent } from "./IGlyphComponent";
import type { IGlyphOutline } from "./IGlyphOutline";
import type {
  IReadTrueTypeGlyphOutlineProps,
} from "./IReadTrueTypeGlyphOutlineProps";
import type { ISpan } from "./ISpan";
import { at } from "./at";
import { components } from "./components";
import { place } from "./place";
import { simple } from "./simple";

/**
 * Read the points of a glyph and of all glyphs that it is composed of. A list of open
 * glyphs stands in place of recursion, so any depth of nesting without a loop is read.
 *
 * @todo `IAutoMovieFont` has no list of findings. Once it does, a glyph that nests deeper
 *   than `maxComponentDepth` of the font's `maxp` table is reported there.
 */
export function read(
  props: IReadTrueTypeGlyphOutlineProps,
  root: number,
): IGlyphOutline {
  const open: Map<number, IOpenGlyph> = new Map();
  const stack: IOpenGlyph[] = [];
  enter(root);
  while (stack.length > 0) {
    const top: IOpenGlyph = stack[stack.length - 1]!;
    const component: IGlyphComponent | undefined = top.components[top.next];
    if (component === undefined) {
      props.outlines.set(top.glyph, top.outline);
      open.delete(top.glyph);
      stack.pop();
      continue;
    }
    const source: IGlyphOutline | undefined = props.outlines.get(
      component.glyph,
    );
    if (source === undefined) enter(component.glyph);
    else {
      place(top.glyph, top.outline, component, source);
      ++top.next;
    }
  }
  return props.outlines.get(root)!;

  function enter(glyph: number): void {
    if (props.outlines.has(glyph)) return;
    if (open.has(glyph))
      throw new Error(
        `TrueType composite glyph ${root} contains itself through glyph ${glyph}`,
      );
    if (glyph < 0 || glyph + 1 >= props.loca.length)
      throw new Error(
        `TrueType glyph ${glyph} is past the font's ${formatCount(props.loca.length - 1, "glyph")}`,
      );
    const start: number = props.glyf + props.loca[glyph]!;
    const end: number = props.glyf + props.loca[glyph + 1]!;
    if (end === start) {
      props.outlines.set(glyph, { points: [], ends: [] });
      return;
    }
    const span: ISpan = { reader: props.reader, end, glyph };
    const count: number = at(span, start, 2, "i16");
    if (count >= 0) {
      props.outlines.set(glyph, simple(span, start + 10, count));
      return;
    }
    const entry: IOpenGlyph = {
      glyph,
      components: components(span, start + 10),
      next: 0,
      outline: { points: [], ends: [] },
    };
    open.set(glyph, entry);
    stack.push(entry);
  }
}

/** A composite glyph whose components are still being placed. */
interface IOpenGlyph {
  readonly glyph: number;
  readonly components: readonly IGlyphComponent[];
  readonly outline: IGlyphOutline;
  /** Index of the component to place next. */
  next: number;
}
