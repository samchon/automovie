import type { IHostOption } from "../command/IHostOption";
import { PAGE_TIMEOUT_DEFAULT } from "../page/PAGE_TIMEOUT_DEFAULT";
import type { IReviewActivity } from "./IReviewActivity";
import { REVIEW_ACTIVITIES } from "./REVIEW_ACTIVITIES";
import { REVIEW_DECISIONS } from "./REVIEW_DECISIONS";
import { REVIEW_MODES } from "./REVIEW_MODES";

/** The options `automovie review` takes. */
export const REVIEW_OPTIONS: readonly IHostOption[] = [
  {
    name: "url",
    modes: [REVIEW_MODES.inspector],
    value: "<address>",
    text: "Address of the running page to record. The inspector declares its playback; another page declares window.__automoviePlayback.",
  },
  {
    name: "seconds",
    modes: [REVIEW_MODES.inspector],
    value: "<s>",
    text: "The wall-clock seconds of playback to record.",
  },
  {
    name: "timeout-ms",
    modes: [REVIEW_MODES.inspector],
    value: "<ms>",
    text: "Longest silence of the page while it loads and before its first frame. Each progress report starts it again.",
    default: String(PAGE_TIMEOUT_DEFAULT),
  },
  {
    name: "file",
    value: "<video>",
    text: "Rendered film a new or rebound mark observes, beside its render-report.json. With --mark alone, where that same film now lies.",
  },
  {
    name: "mark",
    value: "<review.json>",
    text: "Mark to reopen over its exact source bytes, or to rebind with --file and a new time.",
  },
  {
    name: "at",
    modes: [REVIEW_MODES.film],
    value: "<s>",
    text: "The film second a mark observes. Excludes --from and --to.",
  },
  {
    name: "from",
    modes: [REVIEW_MODES.film],
    value: "<s>",
    text: "With --to, the first film second of the observed span.",
  },
  {
    name: "to",
    modes: [REVIEW_MODES.film],
    value: "<s>",
    text: "With --from, the end of that span, above its start.",
  },
  {
    name: "note",
    modes: [REVIEW_MODES.film],
    value: "<text>",
    text: "What the mark records. A rebound mark keeps its note when omitted.",
  },
  {
    name: "reviewer",
    modes: [REVIEW_MODES.film],
    value: "<name>",
    text: "Who decided, with --decision and --viewed.",
  },
  {
    name: "decision",
    modes: [REVIEW_MODES.film],
    value: Object.keys(REVIEW_DECISIONS).join("|"),
    text: "The decision, with --reviewer and --viewed.",
  },
  {
    name: "viewed",
    modes: [REVIEW_MODES.film],
    value: Object.keys(REVIEW_ACTIVITIES).join("|"),
    text: `How the reviewer judged it: ${listActivities("frame")} at --at, or ${listActivities("interval")} over --from and --to.`,
  },
  {
    name: "pick",
    modes: [REVIEW_MODES.film],
    value: "<u>:<v>,...",
    text: "With --file and --at, points as fractions of the picture from its top-left corner. The mark records what lies under them, drawn from the production as it builds now.",
  },
  {
    name: "view",
    modes: [REVIEW_MODES.film],
    value: "<view>",
    text: "With --pick, the view its points lie in, spelled as in capture's --views. Omit it for film, or on a rebound mark to keep its view.",
  },
  {
    name: "module",
    modes: [REVIEW_MODES.film],
    value: "<file>",
    text: "Module a pick is drawn from. A rebound mark keeps its module when omitted.",
  },
  {
    name: "props",
    modes: [REVIEW_MODES.film],
    value: "<json>",
    text: "With --module, the JSON file subjects(props) is called with. Omit it to pass null.",
  },
  {
    name: "out",
    value: "<dir>",
    text: "Folder to write. Omit it to use the review folder, which the command prints.",
  },
];

/** The names of the activities that cover one span. */
function listActivities(span: IReviewActivity["span"]): string {
  return Object.entries(REVIEW_ACTIVITIES)
    .filter(
      ([, activity]: [string, IReviewActivity]): boolean =>
        activity.span === span,
    )
    .map(([name]: [string, IReviewActivity]): string => name)
    .join(" or ");
}
