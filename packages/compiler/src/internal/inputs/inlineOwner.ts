import type { IAutoMovieCompilerOwner } from "@automovie/interface";

import { declarationType } from "./declarationType";

export function inlineOwner(
  data: Readonly<Record<string, unknown>>,
  field: string,
  located: boolean,
): IAutoMovieCompilerOwner | undefined {
  if (!Object.hasOwn(data, "id") || data.type === "reference") return;
  const id: string = data.id as string;
  if (located && declarationType(data.type)) return { type: data.type, id };
  switch (field) {
    case "performers": return { type: "performer", id };
    case "props": return { type: "prop", id };
    case "actions": return { type: "action", id };
    case "layers": return { type: "layer", id };
    case "parts": return { type: "part", id };
    case "entries":
    case "commands":
      return { type: data.type as string, id };
    default: return;
  }
}
