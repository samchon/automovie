import type { IAutoMovieHostChromium } from "../../capture/IAutoMovieHostChromium";

/** Forward browser diagnostics independently of progress and uncaught script errors. */
export function reportPageConsole(
  source: "Draw" | "Recorded",
  message: IAutoMovieHostChromium.IConsoleMessage,
  progress?: (text: string) => void,
): void {
  const level: string = message.type();
  if (level === "warning") console.warn(`${source} page warning:`, message.text());
  else if (level === "error") console.error(`${source} page console:`, message.text());
  else if (level === "info") progress?.(message.text());
}
