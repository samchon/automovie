# src/templates/focus/AutoMovieEnvironmentFocus.ts#AutoMovieEnvironmentFocus.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareFocus.ts`, which uses only the public `AutoMovieEnvironmentRoom.furnishedRoom`. The pieces are the caller's focus and the stations, whose relation receives `type: "outline"`, `of` the focus identifier and `facing: "toward"`. That facing is the stated purpose of the template and a declared relation, and the outline, gap and positions are solved by the compiler. `src/templates/focus/AutoMovieEnvironmentFocus.test.ts#places stations around a horizontal cylinder` and `src/templates/focus/AutoMovieEnvironmentFocus.test.ts#keeps its relations in three places as the focus changes size` check the relation as the focus changes. `src/templates/focus/AutoMovieEnvironmentStations.test.ts#replaces one supplied item inside a keyed relation around a focus` covers keyed replacement through the public consumer of this function, and `src/templates/focus/AutoMovieEnvironmentStations.test.ts#reports a missing layout anchor and retains the other station` shows a fault reported beside retained results.

The focus and station files passed with the rest of the Environments suite at commit 720fe02abb2 (CI run 52530462064, job 162522273720: 25 files, 340 tests). The answer is for that commit, not for later uncommitted compiler edits.

- satisfied: true
