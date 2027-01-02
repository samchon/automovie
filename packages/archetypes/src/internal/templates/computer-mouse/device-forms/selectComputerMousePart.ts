import type { AutoMovieArchetypeComputerMouse } from "../../../../templates/props/AutoMovieArchetypeComputerMouse";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { MOUSE_BUILD } from "../computer-mouse/MOUSE_BUILD";
import { declareMousepadPart } from "./declareMousepadPart";
import { COMPUTER_MOUSE_REFERENCE } from "./COMPUTER_MOUSE_REFERENCE";
import { declareMousePart } from "./declareMousePart";

export function selectComputerMousePart(params: AutoMovieArchetypeComputerMouse.IPartParams = {}): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeComputerMouse.IBuild = { ...MOUSE_BUILD, ...params.build };
  return params.kind === "mousepad"
    ? declareMousepadPart(params, COMPUTER_MOUSE_REFERENCE.mousepad, build)
    : declareMousePart(params, COMPUTER_MOUSE_REFERENCE.mouse, build);
}
