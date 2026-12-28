import { ImportFault } from "../fault/ImportFault";
import { takePart } from "../fault/takePart";
import { formatCount } from "../text/formatCount";
import type { IGlyphComponent } from "./IGlyphComponent";
import type { IGlyphOutline } from "./IGlyphOutline";
import type {
  IReadTrueTypeGlyphOutlineProps,
} from "./IReadTrueTypeGlyphOutlineProps";
import type { ISpan } from "./ISpan";
import { MAX_GLYPH_POINTS } from "./MAX_GLYPH_POINTS";
import { at } from "./at";
import { components } from "./components";
import { place } from "./place";
import { simple } from "./simple";

/**
 * Read the points of a glyph and of all glyphs that it is composed of. A list of open
 * glyphs stands in place of recursion, so any depth of nesting without a loop is read.
 *
 * A glyph whose data cannot be read has no points. A component that contains its own
 * composite is left out, and so are those past the points that a glyph can number.
 */
export function read(
  props: IReadTrueTypeGlyphOutlineProps,
  root: number,
): IGlyphOutline {
  const open: Set<number> = new Set();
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
    if (source === undefined && open.has(component.glyph)) {
      tell(
        top.glyph,
        `Component ${top.next} is glyph ${component.glyph}, which contains this one. It was left out.`,
      );
      ++top.next;
    } else if (source === undefined) enter(component.glyph);
    else if (
      top.outline.points.length + source.points.length >
      MAX_GLYPH_POINTS
    ) {
      tell(
        top.glyph,
        `Component ${top.next} takes the glyph past the ${MAX_GLYPH_POINTS} points that the format can number. It and the components after it were left out.`,
      );
      top.next = top.components.length;
    } else {
      place(top.glyph, top.outline, component, source, props.findings);
      ++top.next;
    }
  }
  return props.outlines.get(root)!;

  function tell(glyph: number, reason: string): void {
    props.findings.push({ path: `glyf[${glyph}]`, reason });
  }

  /** Reads a glyph that is not composed, or opens one that is. */
  function enter(glyph: number): void {
    if (props.outlines.has(glyph)) return;
    const outline: IGlyphOutline | null = takePart(
      props.findings,
      (): IGlyphOutline | null => start(glyph),
      { points: [], ends: [], depth: 0, origin: 0 },
      "The glyph was read as empty.",
    );
    if (outline !== null) props.outlines.set(glyph, outline);
  }

  /** Points of a glyph, or null for a composite one, which it opens. */
  function start(glyph: number): IGlyphOutline | null {
    const from: number | undefined = props.loca[glyph];
    const to: number | undefined = props.loca[glyph + 1];
    if (from === undefined || to === undefined)
      throw new ImportFault(
        `glyf[${glyph}]`,
        `The loca table locates ${formatCount(Math.max(0, props.loca.length - 1), "glyph")}.`,
      );
    if (to < from || (from < to && from >= props.glyf.length))
      throw new ImportFault(
        `glyf[${glyph}]`,
        `The loca table places the glyph from byte ${from} to ${to} of the ${formatCount(props.glyf.length, "byte")} of outlines.`,
      );
    if (to === from) return { points: [], ends: [], depth: 0, origin: 0 };
    if (to > props.glyf.length)
      tell(
        glyph,
        `The loca table ends the glyph at byte ${to} of the ${formatCount(props.glyf.length, "byte")} of outlines. It was read up to their end.`,
      );
    const offset: number = props.glyf.offset + from;
    const span: ISpan = {
      reader: props.reader,
      end: props.glyf.offset + Math.min(to, props.glyf.length),
      glyph,
    };
    const count: number = at(span, offset, 2, "i16");
    const bearing: number | null = props.bearing(glyph);
    const origin: number =
      bearing === null ? 0 : at(span, offset + 2, 2, "i16") - bearing;
    if (count >= 0) return simple(span, offset + 10, count, origin);
    stack.push({
      glyph,
      components: components(span, offset + 10),
      next: 0,
      outline: { points: [], ends: [], depth: 0, origin },
    });
    open.add(glyph);
    return null;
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
