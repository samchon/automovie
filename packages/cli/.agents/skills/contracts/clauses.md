# Launcher and scaffold

## Complete scaffold and resolving instructions

One version of this package and one set of arguments give the same files with the same text on every machine. Every relative link and heading anchor of the installed instructions resolves inside the installed tree, every page is reachable from `AGENTS.md`, every SDK package a page names is in the installed catalogs, and no source note, placeholder or fact about this repository remains. A reinstall keeps every file the user wrote or changed.

## Deterministic commands and honest refusal

The same tokens, working directory and files give the same request, output and exit status. The launcher handles only `create`, `add`, version and help, and forwards every other token unread and in order. Refuse an argument, name, folder, settings file or record the launcher cannot honor before writing anything, name what was refused and where it came from, and exit with a failure. Never report success for work not done.

## Explicit inputs and bounded effects

Each operation reads only its arguments, the working directory, the files it names and this package, and keeps no module state that changes a later operation. It writes only below its target and in the workspace file it completes, leaves nothing behind that it did not report, and leaves no change for a request it refuses. Loading a command loads no module the command does not run.

## Public verification on unrelated layouts

Test the promise through the public API or the installed executable on unrelated names, scripts, folder depths, workspace files and hosts, including refusals and failure paths. Name the tests and what they vary. CI runs on Linux; a change to paths, renames or folder names is also verified on Windows or reported as unverified.
