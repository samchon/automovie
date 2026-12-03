# automovie

The `automovie` command creates AutoMovie productions and inspects, captures, renders, reviews and tests them.

## Start a production

```sh
npx automovie create my-film
```

Then follow the new production's `README.md`.

## Commands

Run `add` at a workspace root and every other command after `create` from a production directory.

| Command | Does |
| --- | --- |
| `create <dir>` | Write a production, or a workspace root with `--workspace` |
| `add shorts/<name>` | Add a production; `series/<name>` for a long one |
| `inspect --module <file>` | Serve the inspector page for a module's subjects |
| `capture --module <file>` | Draw stills, contact sheets and `record.json` |
| `render --module <file>` | Encode one subject as `film.mp4` and its report |
| `review --url <url> --seconds <s>` | Record inspector playback as a video |
| `check` | Read the production's observations or run its checks |
| `test` | Run the exported `test_` functions under `test/features/` |
| `physics <input> <output>` | Precompute a module's physics playback archive |
| `motion-take <action>` | Save, open or branch a motion take |
| `candidate <action>` | Record or summarize delivery candidates |

`automovie --help` lists every option.
